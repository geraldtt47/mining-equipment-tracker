/** PowerSync table definitions (SDK-agnostic). Mapped in apps/web via @powersync/web adapter. */
export const hierarchyPowerSyncTables = {
  sites: {
    name: "sites",
    columns: [
      "name",
      "slug",
      "organization_id",
      "archived_at",
      "created_at",
      "updated_at",
    ] as const,
  },
  sections: {
    name: "sections",
    columns: [
      "site_id",
      "name",
      "description",
      "sort_order",
      "organization_id",
      "created_at",
      "updated_at",
    ] as const,
  },
  flotation_cells: {
    name: "flotation_cells",
    columns: [
      "cell_number",
      "cell_type",
      "description",
      "image_url",
      "section_id",
      "created_at",
      "updated_at",
    ] as const,
  },
  component_templates: {
    name: "component_templates",
    columns: [
      "name",
      "sort_order",
      "site_id",
      "created_at",
      "updated_at",
    ] as const,
  },
  user_site_assignments: {
    name: "user_site_assignments",
    columns: [
      "user_id",
      "site_id",
      "section_id",
      "cell_id",
      "scope_key",
      "created_at",
      "updated_at",
    ] as const,
  },
} as const

export type HierarchyPowerSyncTableName = keyof typeof hierarchyPowerSyncTables
