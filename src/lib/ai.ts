// Google Gemini API — FREE, no credit card needed
// Get key at: aistudio.google.com → Get API key

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"

const TIPS: Record<string, string[]> = {
  dental:        ["Rinse with warm salt water tonight","Avoid hard foods for 24h","Brush gently twice a day"],
  cardiology:    ["Avoid salty foods today","Take a gentle 10-min walk","Monitor your blood pressure"],
  dermatology:   ["Keep the area moisturized","Avoid direct sun exposure","Don't scratch the area"],
  orthopedics:   ["Do exercises gently","Apply ice if swollen","Keep limb elevated when resting"],
  pediatrics:    ["Ensure your child drinks fluids","Rest is important","Monitor temperature every 4h"],
  ophthalmology: ["Avoid rubbing your eyes","Wear sunglasses outdoors","Use eye drops as prescribed"],
  gynecology:    ["Rest and stay hydrated","Take medications on time","Avoid strenuous activity"],
  ent:           ["Steam inhalation helps","Stay warm, avoid cold drinks","Use nasal spray as directed"],
  general:       ["Drink plenty of water","Get adequate sleep","Take medications with food"],
}

interface Params {
  patientFirstName:      string
  clinicName:            string
  specialty?:            string
  diagnosis?:            string
  messageType:           "medication"|"appointment"|"health_tip"|"review"
  medicationName?:       string
  medicationIntervalHrs?:number
  appointmentDate?:      string
}

export async function generateMessage(p: Params): Promise<string> {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error("GEMINI_API_KEY missing from .env.local")

  const clinic = process.env.CLINIC_NAME || p.clinicName
  const tips   = (p.specialty ? TIPS[p.specialty] : null) ?? TIPS.general

  let prompt = ""
  if (p.messageType === "medication") {
    prompt = `Friendly medical assistant for ${clinic}.
Write a SHORT WhatsApp medication reminder.
Patient: ${p.patientFirstName} | Medication: ${p.medicationName} | Hours since prescription: ${p.medicationIntervalHrs}
Rules: Arabic first, English below. Max 2 sentences each. Warm tone. Include medication name + clinic name.
Reply with ONLY the message.`
  } else if (p.messageType === "appointment") {
    prompt = `Friendly medical assistant for ${clinic}.
Write a SHORT WhatsApp appointment reminder.
Patient: ${p.patientFirstName} | Appointment: ${p.appointmentDate}
Rules: Arabic first, English below. Max 2 sentences each. Ask them to reply to confirm.
Reply with ONLY the message.`
  } else if (p.messageType === "health_tip") {
    prompt = `Friendly medical assistant for ${clinic}.
Write a SHORT WhatsApp health tip after a visit.
Patient: ${p.patientFirstName} | Specialty: ${p.specialty||"general"} | Tips: ${tips.join("; ")}
Rules: Arabic first, English below. ONE practical tip. Max 2 sentences each. Sign off with clinic name.
Reply with ONLY the message.`
  } else {
    prompt = `Friendly medical assistant for ${clinic}.
Write a SHORT WhatsApp review request.
Patient: ${p.patientFirstName}
Rules: Arabic first, English below. Polite, not pushy. Max 2 sentences each. Thank them + ask for a review.
Reply with ONLY the message.`
  }

  const res = await fetch(`${GEMINI_URL}?key=${key}`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({
      contents:         [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
    }),
  })

  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`)
  const data = await res.json()
  return (data.candidates?.[0]?.content?.parts?.[0]?.text ?? "").trim()
}
