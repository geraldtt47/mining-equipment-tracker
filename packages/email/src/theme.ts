/** Teal brand tokens aligned with @repo/theme vega preset (hex for React Email inline styles). */
export const emailTheme = {
  primary: "#0d9488",
  primaryForeground: "#f0fdfa",
  background: "#f0fdfa",
  cardBackground: "#ffffff",
  foreground: "#0f172a",
  mutedForeground: "#64748b",
  border: "#99f6e4",
  link: "#0d9488",
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Ubuntu, sans-serif',
  alert: {
    criticalBackground: "#fef2f2",
    criticalBorder: "#fecaca",
    criticalHeading: "#991b1b",
    breakdownBackground: "#fff7ed",
    breakdownBorder: "#fed7aa",
    breakdownHeading: "#9a3412",
  },
} as const;

export const EMAIL_LOGO_URL =
  process.env.EMAIL_LOGO_URL ?? "https://app.mydomain.com/logo-email.png";
