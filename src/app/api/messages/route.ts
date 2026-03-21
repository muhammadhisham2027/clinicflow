import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(req: NextRequest) {
  const clinicId = req.nextUrl.searchParams.get("clinicId")
  if (!clinicId) return NextResponse.json({ error: "clinicId required" }, { status: 400 })
  const messages = await db.scheduledMessage.findMany({
    where: { patient: { clinicId } },
    include: { patient: { select: { firstName: true, lastName: true, phone: true } } },
    orderBy: { scheduledAt: "asc" }, take: 100,
  })
  return NextResponse.json({ messages })
}
