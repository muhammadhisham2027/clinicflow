import { Worker, type Job } from "bullmq"
import { sendMessage } from "../lib/sender"
import { db } from "../lib/db"
import type { MessageJobData } from "../lib/queue"

const connection = { url: process.env.REDIS_URL! }

console.log("🚀 ClinicFlow worker started — watching queue...")

const worker = new Worker<MessageJobData>(
  "send-messages",
  async (job: Job<MessageJobData>) => {
    const { messageId, phone, body, channel } = job.data
    const result = await sendMessage({ to: phone, body, channel })
    if (result.success) {
      await db.scheduledMessage.update({
        where: { id: messageId },
        data: { status: "sent", sentAt: new Date(), twilioSid: result.sid },
      })
      console.log(`✅ Sent ${channel} → ${phone}`)
    } else {
      await db.scheduledMessage.update({
        where: { id: messageId },
        data: { status: "failed", errorMsg: result.error },
      })
      throw new Error(result.error)
    }
  },
  { connection, concurrency: 5 }
)

worker.on("failed", (job, err) => console.error(`Job ${job?.id} failed:`, err.message))
process.on("SIGTERM", async () => { await worker.close(); process.exit(0) })
