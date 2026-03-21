import { Queue } from "bullmq"

export const connection = {
  url: process.env.REDIS_URL!,
}

export const messageQueue = new Queue("send-messages", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 5000 },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
})

export interface MessageJobData {
  messageId: string
  patientId: string
  phone:     string
  body:      string
  channel:   string
}
 
