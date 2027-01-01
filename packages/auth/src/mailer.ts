import nodemailer from "nodemailer"
import type Transporter from "nodemailer/lib/mailer/index.js"

export type SendMailOptions = {
  to: string
  subject: string
  html: string
  text?: string
}

let transporter: Transporter | null = null

function getTransporter(): Transporter {
  if (transporter) {
    return transporter
  }

  const host = process.env.SMTP_HOST ?? "localhost"
  const port = Number(process.env.SMTP_PORT ?? 1025)
  const secure = process.env.SMTP_SECURE === "true" || port === 465

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: process.env.SMTP_USER
      ? {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        }
      : undefined,
  })

  return transporter
}

export async function sendMail(options: SendMailOptions): Promise<void> {
  const from =
    process.env.EMAIL_FROM ?? "ConMon <noreply@mydomain.com>"

  await getTransporter().sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  })
}
