import { Queue } from "bullmq"
import IORedis from "ioredis"

export const redis = new IORedis(process.env.REDIS_URL!, {
  maxRetriesPerRequest: null,
})

export const messageQueue = new Queue("send-messages", {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 100,
    removeOnFail:     200,
  },
})

export interface MessageJobData {
  messageId: string
  patientId: string
  phone:     string
  body:      string
  channel:   string
}
