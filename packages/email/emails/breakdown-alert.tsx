import {
  Body,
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

export type BreakdownAlertEmailProps = {
  cellNumber: string
  sectionName: string
  breakdownType: string
  description: string
  startTime: string
  endTime: string
  fitterArtisan: string
  reportedBy: string
  dashboardLink: string
}

export default function BreakdownAlertEmail({
  cellNumber = "440FT30-1",
  sectionName = "B SECTION",
  breakdownType = "Mechanical",
  description = "Rotor seizure",
  startTime = "2026-08-17 10:15",
  endTime = "2026-08-17 12:30",
  fitterArtisan = "John Smith",
  reportedBy = "ConMon Artisan",
  dashboardLink = "https://app.mydomain.com",
}: BreakdownAlertEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Breakdown reported: {cellNumber} — {breakdownType}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Img
            src={EMAIL_LOGO_URL}
            alt="ConMon"
            width={120}
            style={logo}
          />
          <Heading style={heading}>Breakdown / incident report</Heading>
          <Section style={details}>
            <Text style={detailRow}>
              <strong>Cell No.:</strong> {cellNumber}
            </Text>
            <Text style={detailRow}>
              <strong>Section:</strong> {sectionName}
            </Text>
            <Text style={detailRow}>
              <strong>Type:</strong> {breakdownType}
            </Text>
            <Text style={detailRow}>
              <strong>Description:</strong> {description}
            </Text>
            <Text style={detailRow}>
              <strong>Start:</strong> {startTime}
            </Text>
            <Text style={detailRow}>
              <strong>End:</strong> {endTime}
            </Text>
            <Text style={detailRow}>
              <strong>Fitter artisan:</strong> {fitterArtisan}
            </Text>
            <Text style={detailRow}>
              <strong>Reported by:</strong> {reportedBy}
            </Text>
          </Section>
          <Text style={paragraph}>
            View the full record:{" "}
            <a href={dashboardLink} style={link}>
              {dashboardLink}
            </a>
          </Text>
        </Container>
      </Body>
    </Html>
  )
}

const main = {
  backgroundColor: emailTheme.alert.breakdownBackground,
  fontFamily: emailTheme.fontFamily,
}

const container = {
  backgroundColor: emailTheme.cardBackground,
  margin: "0 auto",
  padding: "32px 24px",
  borderRadius: "8px",
  maxWidth: "520px",
  border: `1px solid ${emailTheme.alert.breakdownBorder}`,
}

const logo = {
  display: "block",
  margin: "0 0 16px",
}

const heading = {
  fontSize: "22px",
  fontWeight: "600" as const,
  color: emailTheme.alert.breakdownHeading,
  margin: "0 0 16px",
}

const paragraph = {
  fontSize: "15px",
  lineHeight: "24px",
  color: emailTheme.mutedForeground,
}

const link = {
  color: emailTheme.link,
  textDecoration: "underline",
}

const details = {
  backgroundColor: emailTheme.background,
  borderRadius: "6px",
  padding: "16px",
  margin: "16px 0",
}

const detailRow = {
  fontSize: "14px",
  lineHeight: "22px",
  color: emailTheme.mutedForeground,
  margin: "4px 0",
}
