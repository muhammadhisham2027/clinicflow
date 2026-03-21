import { db } from "./db"
import { generateMessage } from "./ai"
import type { Patient, Medication } from "@prisma/client"

const CLINIC = process.env.CLINIC_NAME || "Your Clinic"

interface PatientWithMeds extends Patient { medications: Medication[] }

export async function scheduleMessagesForPatient(patient: PatientWithMeds) {
  const msgs:  { type: string; body: string; channel: string; scheduledAt: Date }[] = []
  const ch = patient.channel === "sms" ? "sms" : "whatsapp"

  // 1 — Medication reminders
  for (const med of patient.medications) {
    const at = new Date(patient.visitDate)
    at.setHours(at.getHours() + med.intervalHrs)
    if (at <= new Date()) at.setTime(Date.now() + 30 * 60 * 1000)

    const body = await generateMessage({
      patientFirstName: patient.firstName, clinicName: CLINIC,
      specialty: patient.specialty ?? undefined,
      messageType: "medication",
      medicationName: med.name, medicationIntervalHrs: med.intervalHrs,
    })
    msgs.push({ type: "medication", body, channel: ch, scheduledAt: at })
  }

  // 2 — Health tip at 9 PM today
  const tipAt = new Date(patient.visitDate)
  tipAt.setHours(21, 0, 0, 0)
  if (tipAt <= new Date()) tipAt.setDate(tipAt.getDate() + 1)

  msgs.push({
    type: "health_tip", channel: ch, scheduledAt: tipAt,
    body: await generateMessage({
      patientFirstName: patient.firstName, clinicName: CLINIC,
      specialty: patient.specialty ?? undefined,
      diagnosis: patient.diagnosis ?? undefined,
      messageType: "health_tip",
    }),
  })

  // 3 — Appointment reminder 24 h before
  if (patient.nextAppt) {
    const remAt = new Date(patient.nextAppt)
    remAt.setHours(remAt.getHours() - 24)
    if (remAt > new Date()) {
      msgs.push({
        type: "appointment", channel: ch, scheduledAt: remAt,
        body: await generateMessage({
          patientFirstName: patient.firstName, clinicName: CLINIC,
          messageType: "appointment",
          appointmentDate: patient.nextAppt.toLocaleDateString("en-GB", {
            weekday: "long", day: "numeric", month: "long",
          }),
        }),
      })
    }
  }

  // 4 — Review request 3 days later at 11 AM
  const revAt = new Date(patient.visitDate)
  revAt.setDate(revAt.getDate() + 3)
  revAt.setHours(11, 0, 0, 0)

  msgs.push({
    type: "review", channel: ch, scheduledAt: revAt,
    body: await generateMessage({
      patientFirstName: patient.firstName, clinicName: CLINIC,
      messageType: "review",
    }),
  })

  const created = await db.scheduledMessage.createMany({
    data: msgs.map(m => ({
      patientId: patient.id, type: m.type, body: m.body,
      channel: m.channel, scheduledAt: m.scheduledAt, status: "queued",
    })),
  })

  return { count: created.count, messages: msgs }
}
