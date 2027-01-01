import type { Metadata, Viewport } from "next"
import "./globals.css"

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}

export const metadata: Metadata = {
  title: "ConMon · Equipment condition monitoring",
  description:
    "Offline-first equipment condition monitoring for flotation cells, valves, pumps, and conveyor belts — with photo-backed scores crews can trust.",
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }],
  },
  openGraph: {
    title: "ConMon · Equipment condition monitoring",
    description:
      "Offline-first equipment condition monitoring for mining maintenance crews.",
    type: "website",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
