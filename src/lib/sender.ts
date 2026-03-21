import twilio from "twilio"

const client = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!)

export async function sendMessage(p: { to: string; body: string; channel: string }) {
  const phone = normalise(p.to)
  try {
    const msg = p.channel === "whatsapp"
      ? await client.messages.create({ from: process.env.TWILIO_WHATSAPP_FROM!, to: `whatsapp:${phone}`, body: p.body })
      : await client.messages.create({ from: process.env.TWILIO_SMS_FROM!, to: phone, body: p.body })
    return { success: true, sid: msg.sid }
  } catch (e: any) {
    console.error("[sender] failed:", e.message)
    return { success: false, error: e.message }
  }
}

function normalise(phone: string): string {
  const d = phone.replace(/\D/g, "")
  if (phone.startsWith("+")) return "+" + d
  if (d.startsWith("0"))     return "+2" + d   // Egyptian 01x → +201x
  return "+" + d
}
