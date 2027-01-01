import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Section,
  Text,
} from "@react-email/components"
import { EMAIL_LOGO_URL, emailTheme } from "../src/theme"

export type PasswordResetEmailProps = {
  resetLink: string
  userName: string
}

export default function PasswordResetEmail({
  resetLink = "https://app.mydomain.com/reset-password",
  userName = "User",
}: PasswordResetEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Reset your ConMon password</Preview>
      <Body style={main}>
        <Container style={container}>
          <Img
            src={EMAIL_LOGO_URL}
            alt="ConMon"
            width={160}
            style={logo}
          />
          <Heading style={heading}>Reset your password</Heading>
          <Text style={paragraph}>Hi {userName},</Text>
          <Text style={paragraph}>
            We received a request to reset your ConMon password. Click the button
            below to choose a new password.
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={resetLink}>
              Reset password
            </Button>
          </Section>
          <Text style={footer}>
            If you did not request this, you can safely ignore this email.
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: emailTheme.background,
  fontFamily: emailTheme.fontFamily,
}

const container = {
  backgroundColor: emailTheme.cardBackground,
  margin: "0 auto",
  padding: "32px 24px",
  borderRadius: "8px",
  maxWidth: "480px",
  border: `1px solid ${emailTheme.border}`,
}

const logo = {
  display: "block",
  margin: "0 auto 24px",
}

const heading = {
  fontSize: "24px",
  fontWeight: "600" as const,
  color: emailTheme.foreground,
  margin: "0 0 16px",
}

const paragraph = {
  fontSize: "16px",
  lineHeight: "24px",
  color: emailTheme.mutedForeground,
}

const buttonContainer = {
  margin: "24px 0",
}

const button = {
  backgroundColor: emailTheme.primary,
  borderRadius: "6px",
  color: emailTheme.primaryForeground,
  fontSize: "16px",
  fontWeight: "600" as const,
  textDecoration: "none",
  textAlign: "center" as const,
  display: "block",
  padding: "12px 24px",
}

const footer = {
  fontSize: "12px",
  color: emailTheme.mutedForeground,
}
