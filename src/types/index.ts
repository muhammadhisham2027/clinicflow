export type Channel       = "whatsapp" | "sms" | "auto"
export type MessageType   = "medication" | "appointment" | "health_tip" | "review"
export type MessageStatus = "queued" | "sent" | "failed"

export interface CreatePatientInput {
  firstName:   string
  lastName?:   string
  phone:       string
  age?:        number
  gender?:     string
  channel:     Channel
  specialty?:  string
  visitType?:  string
  diagnosis?:  string
  visitDate?:  string
  nextAppt?:   string
  clinicId:    string
  medications: { name: string; frequency: string; intervalHrs: number }[]
}

export interface CreatePatientResponse {
  success:        boolean
  patientId:      string
  messagesQueued: number
  messages:       { type: MessageType; scheduledAt: string; body: string }[]
}
