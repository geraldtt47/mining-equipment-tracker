export type LandingNavLink = {
  href: string
  label: string
}

export type LandingProblem = {
  id: string
  title: string
  description: string
}

export type LandingBentoFeature = {
  id: string
  title: string
  description: string
  chip: string
  variant?: "featured" | "wide"
  comingSoon?: boolean
}

export type LandingShowcase = {
  id: string
  reverse?: boolean
  title: string
  lead: string
  bullets: string[]
  ctaLabel: string
  chromeLabel: string
  imageFile: string
  imageAlt: string
  imageWidth: number
  imageHeight: number
  captionTitle: string
  captionBody: string
  dialogTitle: string
}

export type LandingRolePanel = {
  id: "manager" | "artisan" | "admin"
  label: string
  title: string
  lead: string
  bullets: string[]
  chromeLabel: string
  imageFile: string
  imageAlt: string
  captionTitle: string
  captionBody: string
  dialogTitle: string
}

export type LandingGalleryItem = {
  id: string
  imageFile: string
  imageAlt: string
  title: string
  description: string
  dialogTitle: string
}

export type LandingDiffCard = {
  id: string
  label: string
  title: string
  problem: string
  solution: string
}

export type LandingPlan = {
  id: string
  name: string
  badge: string
  price: string
  note: string
  features: string[]
  ctaLabel: string
  featured?: boolean
  popular?: boolean
}

export const primaryNavLinks: LandingNavLink[] = [
  { href: "#problems", label: "Problems" },
  { href: "#features", label: "Features" },
  { href: "#product-ui", label: "Screenshots" },
  { href: "#roles", label: "Roles" },
  { href: "#whats-different", label: "What's Different" },
  { href: "#pricing", label: "Pricing Plans" },
]

export const heroEquipmentChips = [
  "Flotation Cells",
  "Valves",
  "Pumps",
  "Conveyor Belts",
]

export const problems: LandingProblem[] = [
  {
    id: "problem-offline",
    title: "No Network on the Floor",
    description:
      "Inspections stall when plant Wi‑Fi drops. Condition logs never leave the clipboard.",
  },
  {
    id: "problem-evidence",
    title: "Scores Without Evidence",
    description:
      "Low condition scores without damage photos leave managers guessing on valves, pumps, and cells.",
  },
  {
    id: "problem-hierarchy",
    title: "Assets Blur Across Sheets",
    description:
      "Flotation cells, sections, and sites blur across clipboards. The wrong belt or pump gets the note.",
  },
  {
    id: "problem-roles",
    title: "Shared Logins Leak Accountability",
    description:
      "Everyone uses one account, so who logged a conveyor belt score becomes impossible to prove.",
  },
  {
    id: "problem-visibility",
    title: "Managers Cannot See Degradation",
    description:
      "Without a live view of latest scores, degrading pumps and cells stay hidden until a breakdown.",
  },
  {
    id: "problem-spares",
    title: "Spare Status Unknown Mid-Incident",
    description:
      "When a cell or valve fails, fitters waste time discovering whether the spare is on site or on order.",
  },
]

export const bentoFeatures: LandingBentoFeature[] = [
  {
    id: "feat-offline",
    title: "Offline Inspection Capture",
    description:
      "Artisans complete condition rounds on tablet without waiting on plant Wi‑Fi. Drafts auto-save until sync returns.",
    chip: "PowerSync drafts",
  },
  {
    id: "feat-scores",
    title: "1–5 Condition Legend",
    description:
      "Shared scoring language across equipment components, with photo gates when scores demand evidence.",
    chip: "Photo on ≤2",
  },
  {
    id: "feat-hierarchy",
    title: "Site → Section → Asset",
    description:
      "Navigate plants the way crews work them: sites, sections, then flotation cells, valves, pumps, and belts.",
    chip: "Searchable cards",
  },
  {
    id: "feat-spares",
    title: "Spares Inventory Alongside Condition",
    description:
      "Log spare availability when a breakdown hits a cell, valve, pump, or belt so fitters know what is on site before the repair window closes. Spares stay linked to the incident and the asset.",
    chip: "On site · On order · Unavailable",
    variant: "featured",
    comingSoon: true,
  },
  {
    id: "feat-roles",
    title: "Role-Scoped Access",
    description:
      "Artisan, Manager, and Admin roles with invite-based onboarding. Assign work to site, section, or asset so crews only see their round.",
    chip: "Artisan · Manager · Admin",
    variant: "wide",
  },
  {
    id: "feat-alerts",
    title: "Breakdowns, Exports & Alerts",
    description:
      "Incidents stay separate from routine monitoring. CSV and PDF export paths, plus per-site notification settings for manager follow-up.",
    chip: "CSV · PDF · Email",
    variant: "wide",
  },
]

export const scoreLegendChips = [
  { score: "1", label: "Severe · photo" },
  { score: "2", label: "Defect · photo" },
  { score: "3", label: "Monitor" },
  { score: "4", label: "Adequate" },
  { score: "5", label: "N/A" },
]

export const productShowcases: LandingShowcase[] = [
  {
    id: "showcase-ai",
    title: "AI Analysis",
    lead: "Review condition patterns across flotation cells and related equipment. Activate analysis and backfill controls from the manager workspace.",
    bullets: [
      "Surface degrading assets before a breakdown",
      "Activate analysis per organization settings",
      "Batch backfill when historical rounds need review",
    ],
    ctaLabel: "Ask about AI Analysis",
    chromeLabel: "AI Analysis",
    imageFile: "ai-analysis.png",
    imageAlt:
      "ConMon AI Analysis screen asking about component wear trends for flotation cells, with suggested questions for critical rotors and disperser damage",
    imageWidth: 1850,
    imageHeight: 957,
    captionTitle: "AI Analysis",
    captionBody:
      "Ask about submitted inspections in plain language: wear trends, critical rotors, and damage patterns by section.",
    dialogTitle: "AI Analysis",
  },
  {
    id: "showcase-inspection",
    reverse: true,
    title: "Inspection Sheets",
    lead: "Log component condition on flotation cells and other monitored assets with toggles, scores, and required damage photos.",
    bullets: [
      "Tablet-first sheets for plant-floor rounds",
      "Photo required when scores demand evidence",
      "Offline drafts that sync when connectivity returns",
    ],
    ctaLabel: "Ask about Inspections",
    chromeLabel: "Inspection Sheet",
    imageFile: "inspection-sheets.png",
    imageAlt:
      "ConMon inspection sheet scoring a disperser, hood, and rotor from 1 to 5, with a before photo required for a score of 2",
    imageWidth: 1847,
    imageHeight: 960,
    captionTitle: "Inspection Sheet",
    captionBody:
      "Score each component 1–5 or N/A. A score of 2 on the rotor requires a Before photo before the sheet can continue.",
    dialogTitle: "Inspection Sheet",
  },
  {
    id: "showcase-scores",
    title: "Inspection Scores",
    lead: "Every submitted sheet lands as a scored record per cell, with component evidence managers can audit.",
    bullets: [
      "Score summary across disperser, hood, rotor, draft tube, and more",
      "Legend from Severely Damaged to Not Applicable, on every record",
      "Export the submitted inspection to PDF from the same screen",
    ],
    ctaLabel: "Ask about Inspection Scores",
    chromeLabel: "Inspection Scores · 438FT04",
    imageFile: "inspection-scores.png",
    imageAlt:
      "ConMon inspection scores for flotation cell 438FT04 showing component scores and evidence, submitted by the artisan",
    imageWidth: 1851,
    imageHeight: 957,
    captionTitle: "Inspection Scores",
    captionBody:
      "Submitted record for cell 438FT04 with per-component scores and evidence notes.",
    dialogTitle: "Inspection Scores",
  },
  {
    id: "showcase-damage",
    reverse: true,
    title: "Damage Review",
    lead: "Before-and-after photos for components scored 1 or 2, so critical damage is reviewed with evidence, not memory.",
    bullets: [
      "Filter to all critical scores in one queue",
      "Before and after photos side by side per component",
      "Damage notes stay attached to the cell and component",
    ],
    ctaLabel: "Ask about Damage Review",
    chromeLabel: "Damage Review",
    imageFile: "damage-review.png",
    imageAlt:
      "ConMon damage review showing before and after photos of a severely damaged draft tube scored 1",
    imageWidth: 1847,
    imageHeight: 960,
    captionTitle: "Damage Review",
    captionBody:
      "Severely damaged draft tubes with before-and-after evidence for manager sign-off.",
    dialogTitle: "Damage Review",
  },
  {
    id: "showcase-site",
    title: "Site Dashboard",
    lead: "Plant health at a glance for a whole site: which cells are critical, and whether the shift finished its rounds.",
    bullets: [
      "Plant Health, Critical Alerts, and Shift Completion in one view",
      "Colour-coded cells by section, worst score first",
      "Jump straight to Reports or Damage Review",
    ],
    ctaLabel: "Ask about the Site Dashboard",
    chromeLabel: "Site Dashboard · Valterra Platinum",
    imageFile: "site-dashboard.png",
    imageAlt:
      "ConMon site dashboard for Valterra Platinum showing plant health, critical alerts, shift completion, and colour-coded flotation cells by section",
    imageWidth: 1850,
    imageHeight: 957,
    captionTitle: "Site Dashboard",
    captionBody:
      "Plant health and critical cells for Valterra Platinum, by A, B, and C Section.",
    dialogTitle: "Site Dashboard",
  },
  {
    id: "showcase-reports",
    reverse: true,
    title: "Reports & Exports",
    lead: "Turn submitted inspections into section condition counts and component wear, then export for planning.",
    bullets: [
      "Condition counts by section with grand totals",
      "Component wear breakdown across the circuit",
      "Export to CSV, Excel, or PDF",
    ],
    ctaLabel: "Ask about Reports",
    chromeLabel: "Reports & Exports",
    imageFile: "reports-and-exports.png",
    imageAlt:
      "ConMon reports and exports screen with section condition counts, component wear chart, and CSV, Excel, and PDF export buttons",
    imageWidth: 1847,
    imageHeight: 942,
    captionTitle: "Reports & Exports",
    captionBody:
      "Section condition counts and component wear, exportable to CSV, Excel, or PDF.",
    dialogTitle: "Reports & Exports",
  },
]

export const rolePanels: LandingRolePanel[] = [
  {
    id: "manager",
    label: "Manager",
    title: "Manager Dashboard",
    lead: "Full site navigation for review work: dashboards, shift assignments, flotation circuits, damage review, reports, and AI Analysis.",
    bullets: [
      "Plant health and critical alerts for the whole site",
      "Shift completion so missed rounds are visible",
      "Reports and Damage Review one click away",
    ],
    chromeLabel: "Manager · Site Dashboard",
    imageFile: "manager-dashboard.png",
    imageAlt:
      "ConMon manager dashboard with full site navigation, plant health, critical alerts, and colour-coded flotation cells",
    captionTitle: "Manager Dashboard",
    captionBody:
      "Site operations and platform administration in one navigation.",
    dialogTitle: "Manager Dashboard",
  },
  {
    id: "artisan",
    label: "Artisan",
    title: "Artisan Dashboard",
    lead: "Shift Assignments for the crew on the round: cells assigned to you this shift, sorted by inspection priority.",
    bullets: [
      "Assigned flotation cells by site and section, ready to open",
      "Offline Sync and Inspection History in Field Work",
      "No admin clutter between the artisan and the sheet",
    ],
    chromeLabel: "Artisan · Dashboard",
    imageFile: "artisan-dashboard.png",
    imageAlt:
      "ConMon artisan shift assignments listing flotation cells assigned this shift by section, with offline sync and inspection history",
    captionTitle: "Artisan Dashboard · Shift Assignments",
    captionBody:
      "Cells assigned to you this shift, sorted by inspection priority.",
    dialogTitle: "Artisan Dashboard",
  },
  {
    id: "admin",
    label: "Admin",
    title: "Admin Dashboard",
    lead: "Platform control for the organisation: sites, users and access, and system configuration behind the daily rounds.",
    bullets: [
      "Mining sites setup and organisation scope",
      "Users, roles, and site-create permissions",
      "Audit and system settings in one place",
    ],
    chromeLabel: "Admin · Dashboard",
    imageFile: "admin-dashboard.png",
    imageAlt:
      "ConMon admin site dashboard with platform administration navigation for mining sites setup, users and access, AI settings, and notifications",
    captionTitle: "Admin Dashboard",
    captionBody:
      "The same site view, plus Platform Administration: sites, users, AI settings, and notifications.",
    dialogTitle: "Admin Dashboard",
  },
]

export const adminGalleryItems: LandingGalleryItem[] = [
  {
    id: "shot-users-permissions",
    imageFile: "users-and-permissions.png",
    imageAlt:
      "ConMon users and access screen listing people with Artisan, Manager, and Admin roles, status, and site-create permissions",
    title: "Users & Permissions",
    description:
      "Invite people, assign Artisan, Manager, or Admin roles, and keep site creation Admin-only.",
    dialogTitle: "Users & Permissions",
  },
  {
    id: "shot-manager-role",
    imageFile: "manager-role.png",
    imageAlt:
      "ConMon manager user profile showing role, active status, reporting line, and work history",
    title: "Manager Profile",
    description:
      "Role, status, reporting line, and work history for a site manager.",
    dialogTitle: "Manager Profile",
  },
  {
    id: "shot-artisan-role",
    imageFile: "artisan-role.png",
    imageAlt:
      "ConMon artisan user profile showing submitted inspections, sites inspected, and cells inspected",
    title: "Artisan Profile",
    description:
      "Submitted inspections and cells inspected, tied to the artisan who logged them.",
    dialogTitle: "Artisan Profile",
  },
  {
    id: "shot-ai-settings",
    imageFile: "ai-activation-settings.png",
    imageAlt:
      "ConMon AI activation settings with enable toggle, analysis model selection, and vectorize backfill controls",
    title: "AI Activation Settings",
    description:
      "Enable AI Analysis, choose the model, and backfill vectors for submitted inspections.",
    dialogTitle: "AI Activation Settings",
  },
  {
    id: "shot-system-settings",
    imageFile: "system-settings.png",
    imageAlt:
      "ConMon system settings showing organisation name, slug, and timezone configuration",
    title: "System Settings",
    description:
      "Organisation profile, timezone, and links to specialised admin settings.",
    dialogTitle: "System Settings",
  },
]

export const diffCards: LandingDiffCard[] = [
  {
    id: "diff-offline",
    label: "Offline floor",
    title: "Rounds continue without Wi‑Fi",
    problem: "Signal loss used to stop the clipboard.",
    solution:
      "Offline-first capture with PowerSync drafts that sync when the plant reconnects.",
  },
  {
    id: "diff-evidence",
    label: "Evidence",
    title: "Critical scores need photos",
    problem: "Low scores without images left managers guessing.",
    solution:
      "Scores 1–2 require damage photos before submit. Evidence stays on the asset record.",
  },
  {
    id: "diff-assets",
    label: "Structure",
    title: "Every asset stays in hierarchy",
    problem: "Cells, valves, pumps, and belts blurred across sheets.",
    solution:
      "Organization → Site → Section → Asset, with search and site switcher for multi-plant crews.",
  },
  {
    id: "diff-roles",
    label: "Accountability",
    title: "Roles replace shared logins",
    problem: "One account meant no ownership of a score.",
    solution:
      "Artisan, Manager, and Admin with scoped assignments and invite-based onboarding.",
  },
  {
    id: "diff-visibility",
    label: "Visibility",
    title: "Managers see degradation live",
    problem: "Degrading equipment stayed invisible until failure.",
    solution:
      "Condition legend and review of latest submitted scores across the plant.",
  },
  {
    id: "diff-spares",
    label: "Spares",
    title: "Spare status on the incident",
    problem: "Fitters discovered stock only after arriving.",
    solution:
      "Spares inventory status is logged with the breakdown: on site, on order, or unavailable.",
  },
]

export const pricingPlans: LandingPlan[] = [
  {
    id: "plan-sme",
    name: "SME",
    badge: "Talk To Sales",
    price: "SME Plan",
    note: "Single-tenant organization · equipment condition MVP",
    features: [
      "Offline inspection sheets with auto-save drafts",
      "Condition scores 1–5 with photo requirements",
      "Hierarchy for cells, valves, pumps, and belts",
      "Spares status on breakdown reports",
      "Role invites · Artisan, Manager, Admin",
    ],
    ctaLabel: "Talk To Sales",
  },
  {
    id: "plan-enterprise",
    name: "Enterprise",
    badge: "Talk To Sales",
    price: "Enterprise Plan",
    note: "Everything in SME, plus multi-site depth and SSO",
    featured: true,
    popular: true,
    features: [
      "Multi-site switcher across the organization",
      "SAML SSO for enterprise identity",
      "Per-site notification settings and alert routing",
      "AI Analysis activation and batch backfill",
      "CSV / PDF export paths and dedicated onboarding",
    ],
    ctaLabel: "Talk To Sales",
  },
]

export const contactMailto =
  "mailto:noreply@mydomain.com?subject=ConMon%20pricing%20inquiry"
