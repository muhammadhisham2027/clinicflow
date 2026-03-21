import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { db } from "@/lib/db"
import { scheduleMessagesForPatient } from "@/lib/scheduler"
import { messageQueue } from "@/lib/queue"

const Schema = z.object({
  firstName:   z.string().min(1),
  lastName:    z.string().optional(),
  phone:       z.string().min(8),
  age:         z.number().int().optional(),
  gender:      z.string().optional(),
  channel:     z.enum(["whatsapp","sms","auto"]).default("whatsapp"),
  specialty:   z.string().optional(),
  visitType:   z.string().default("checkup"),
  diagnosis:   z.string().optional(),
  visitDate:   z.string().optional(),
  nextAppt:    z.string().optional(),
  clinicId:    z.string().min(1),
  medications: z.array(z.object({
    name:        z.string().min(1),
    frequency:   z.string().default("1x/day"),
    intervalHrs: z.number().int().min(1).max(72),
  })).default([]),
})

export async function POST(req: NextRequest) {
  try {
    const input = Schema.parse(await req.json())

    const patient = await db.patient.create({
      data: {
        clinicId:  input.clinicId,
        firstName: input.firstName,
        lastName:  input.lastName,
        phone:     input.phone,
        age:       input.age,
        gender:    input.gender,
        channel:   input.channel,
        specialty: input.specialty,
        visitType: input.visitType,
        diagnosis: input.diagnosis,
        visitDate: input.visitDate ? new Date(input.visitDate) : new Date(),
        nextAppt:  input.nextAppt  ? new Date(input.nextAppt)  : null,
        medications: { create: input.medications },
      },
      include: { medications: true },
    })

    const { count, messages } = await scheduleMessagesForPatient(patient)

    const saved = await db.scheduledMessage.findMany({ where: { patientId: patient.id } })
    for (const msg of saved) {
      await messageQueue.add("send-message", {
        messageId: msg.id, patientId: patient.id,
        phone: patient.phone, body: msg.body, channel: msg.channel,
      }, { delay: Math.max(0, msg.scheduledAt.getTime() - Date.now()) })
    }

    return NextResponse.json({ success: true, patientId: patient.id, messagesQueued: count,
      messages: messages.map(m => ({ type: m.type, scheduledAt: m.scheduledAt, body: m.body })) })

  } catch (err) {
    if (err instanceof z.ZodError)
      return NextResponse.json({ success: false, error: "Invalid input", details: err.errors }, { status: 400 })
    console.error("[POST /api/patients]", err)
    return NextResponse.json({ success: false, error: "Something went wrong" }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  const clinicId = req.nextUrl.searchParams.get("clinicId")
  if (!clinicId) return NextResponse.json({ error: "clinicId required" }, { status: 400 })
  const patients = await db.patient.findMany({
    where: { clinicId },
    include: { medications: { select: { name: true, frequency: true } }, _count: { select: { messages: true } } },
    orderBy: { createdAt: "desc" }, take: 50,
  })
  return NextResponse.json({ patients })
}
