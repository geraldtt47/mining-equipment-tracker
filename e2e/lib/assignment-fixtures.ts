import { expect, type APIRequestContext } from "@playwright/test"

type AssignmentRecord = {
  siteId: string
  cellId: string | null
}

export async function getArtisanAssignedCellPath(
  request: APIRequestContext
): Promise<string> {
  const response = await request.get("/api/assignments")
  expect(response.ok()).toBeTruthy()

  const body = (await response.json()) as { assignments: AssignmentRecord[] }
  const cellAssignment = body.assignments.find(
    (assignment) => assignment.cellId !== null
  )

  expect(cellAssignment?.cellId).toBeTruthy()

  return `/sites/${cellAssignment!.siteId}/cells/${cellAssignment!.cellId}`
}
