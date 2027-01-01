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

export type InspectionAlertEmailProps = {
  cellNumber: string
  sectionName: string
  componentName: string
  score: number
  inspectionDate: string
  artisanName: string
  dashboardLink: string
}

export default function InspectionAlertEmail({
  cellNumber = "438FT02-3",
  sectionName = "A SECTION",
  componentName = "Draft tube",
  score = 1,
  inspectionDate = "2026-08-17",
  artisanName = "ConMon Artisan",
  dashboardLink = "https://app.mydomain.com",
}: InspectionAlertEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>
        Critical inspection alert: {cellNumber} — {componentName} score {String(score)}
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Img
            src={EMAIL_LOGO_URL}
            alt="ConMon"
            width={120}
            style={logo}
          />
          <Heading style={heading}>Critical inspection alert</Heading>
          <Text style={paragraph}>
            A component was rated <strong>{score}</strong> during inspection.
          </Text>
          <Section style={details}>
            <Text style={detailRow}>
              <strong>Cell No.:</strong> {cellNumber}
            </Text>
            <Text style={detailRow}>
              <strong>Section:</strong> {sectionName}
            </Text>
            <Text style={detailRow}>
              <strong>Component:</strong> {componentName}
            </Text>
            <Text style={detailRow}>
              <strong>Date:</strong> {inspectionDate}
            </Text>
            <Text style={detailRow}>
              <strong>Artisan:</strong> {artisanName}
            </Text>
          </Section>
          <Text style={paragraph}>
            Review photos and details in the dashboard:{" "}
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
  backgroundColor: emailTheme.alert.criticalBackground,
  fontFamily: emailTheme.fontFamily,
}

const container = {
  backgroundColor: emailTheme.cardBackground,
  margin: "0 auto",
  padding: "32px 24px",
  borderRadius: "8px",
  maxWidth: "520px",
  border: `1px solid ${emailTheme.alert.criticalBorder}`,
}

const logo = {
  display: "block",
  margin: "0 0 16px",
}

const heading = {
  fontSize: "22px",
  fontWeight: "600" as const,
  color: emailTheme.alert.criticalHeading,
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
