import type { PowerSyncDatabase } from "@powersync/web"

import type { InspectionItemRow, InspectionPhotoRow, InspectionRow } from "@/lib/powersync/inspection-repo"

export async function listSubmittedInspections(
  database: PowerSyncDatabase
): Promise<InspectionRow[]> {
  return database.getAll(
    `SELECT * FROM inspections WHERE status = 'SUBMITTED' ORDER BY inspection_date DESC`
  ) as Promise<InspectionRow[]>
}

export async function listSubmittedInspectionItems(
  database: PowerSyncDatabase
): Promise<InspectionItemRow[]> {
  return database.getAll(
    `SELECT inspection_items.* FROM inspection_items
     INNER JOIN inspections ON inspections.id = inspection_items.inspection_id
     WHERE inspections.status = 'SUBMITTED'`
  ) as Promise<InspectionItemRow[]>
}

export async function listSubmittedInspectionPhotos(
  database: PowerSyncDatabase
): Promise<InspectionPhotoRow[]> {
  return database.getAll(
    `SELECT inspection_photos.* FROM inspection_photos
     INNER JOIN inspections ON inspections.id = inspection_photos.inspection_id
     WHERE inspections.status = 'SUBMITTED'`
  ) as Promise<InspectionPhotoRow[]>
}
