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

export type InvitationEmailProps = {
  inviteLink: string
  inviterName: string
  organizationName: string
  role: string
}

export default function InvitationEmail({
  inviteLink = "https://app.mydomain.com/accept-invitation",
  inviterName = "ConMon Admin",
  organizationName = "ConMon",
  role = "MANAGER",
}: InvitationEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>You have been invited to join {organizationName} on ConMon</Preview>
      <Body style={main}>
        <Container style={container}>
          <Img
            src={EMAIL_LOGO_URL}
            alt="ConMon"
            width={160}
            style={logo}
          />
          <Heading style={heading}>Join {organizationName}</Heading>
          <Text style={paragraph}>
            {inviterName} invited you to ConMon as <strong>{role}</strong>.
          </Text>
          <Section style={buttonContainer}>
            <Button style={button} href={inviteLink}>
              Accept invitation
            </Button>
          </Section>
          <Text style={footer}>
            If you did not expect this email, you can ignore it.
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
