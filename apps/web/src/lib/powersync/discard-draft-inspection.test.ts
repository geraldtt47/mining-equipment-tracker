import { beforeEach, describe, expect, test, vi } from "vitest"

import { deleteLocalPhoto } from "./photo-store"
import {
  DiscardDraftInspectionError,
  discardDraftInspection,
} from "./inspection-repo"
import { apiRequest } from "@repo/shared/http"

vi.mock("./photo-store", () => ({
  deleteLocalPhoto: vi.fn(async () => undefined),
}))

vi.mock("@repo/shared/http", () => ({
  apiRequest: vi.fn(async () => undefined),
  HeadlessApiError: class HeadlessApiError extends Error {},
}))

const inspectionRow = {
  id: "insp-1",
  cell_id: "cell-1",
  artisan_id: "artisan-1",
  inspection_date: "2026-08-27T12:00:00.000Z",
  status: "DRAFT" as const,
  organization_id: "org-1",
  created_at: "2026-08-27T12:00:00.000Z",
  updated_at: "2026-08-27T12:00:00.000Z",
}

describe("discardDraftInspection", () => {
  beforeEach(() => {
    vi.mocked(deleteLocalPhoto).mockClear()
    vi.mocked(apiRequest).mockClear()
  })

  test("removes draft inspection, related rows, local photos, and pending crud", async () => {
    const execute = vi.fn(async () => undefined)
    const getOptional = vi.fn(async (query: string, params?: unknown[]) => {
      if (
        query.includes("FROM inspections WHERE id = ?") &&
        params?.[0] === "insp-1"
      ) {
        return inspectionRow
      }
      return null
    })
    const getAll = vi.fn(async (query: string) => {
      if (query.includes("FROM inspection_items")) {
        return [
          {
            id: "item-1",
            inspection_id: "insp-1",
            component_id: "comp-1",
            score: 0,
          },
        ]
      }
      if (query.includes("FROM inspection_photos")) {
        return [
          {
            id: "photo-1",
            inspection_id: "insp-1",
            component_id: "comp-1",
            phase: "BEFORE",
            storage_key: "",
            thumbnail_key: null,
          },
        ]
      }
      if (query.includes("FROM ps_crud")) {
        return [
          {
            id: "1",
            data: JSON.stringify({
              op: "PUT",
              type: "inspections",
              id: "insp-1",
            }),
          },
          {
            id: "2",
            data: JSON.stringify({
              op: "PUT",
              type: "inspection_items",
              id: "item-1",
              data: { inspection_id: "insp-1" },
            }),
          },
          {
            id: "3",
            data: JSON.stringify({
              op: "PUT",
              type: "inspection_photos",
              id: "photo-1",
              data: { inspection_id: "insp-1" },
            }),
          },
          {
            id: "4",
            data: JSON.stringify({ op: "PUT", type: "sites", id: "site-1" }),
          },
        ]
      }
      return []
    })

    const database = { execute, getOptional, getAll }

    await discardDraftInspection({
      database: database as never,
      inspectionId: "insp-1",
      artisanId: "artisan-1",
    })

    expect(deleteLocalPhoto).toHaveBeenCalledWith("photo-1")
    expect(execute).toHaveBeenCalledWith(
      `DELETE FROM inspection_photos WHERE inspection_id = ?`,
      ["insp-1"]
    )
    expect(execute).toHaveBeenCalledWith(
      `DELETE FROM inspection_items WHERE inspection_id = ?`,
      ["insp-1"]
    )
    expect(execute).toHaveBeenCalledWith(
      `DELETE FROM inspections WHERE id = ?`,
      ["insp-1"]
    )
    expect(execute).toHaveBeenCalledWith(`DELETE FROM ps_crud WHERE id = ?`, [
      "1",
    ])
    expect(execute).toHaveBeenCalledWith(`DELETE FROM ps_crud WHERE id = ?`, [
      "2",
    ])
    expect(execute).toHaveBeenCalledWith(`DELETE FROM ps_crud WHERE id = ?`, [
      "3",
    ])
    expect(execute).not.toHaveBeenCalledWith(
      `DELETE FROM ps_crud WHERE id = ?`,
      ["4"]
    )
    expect(apiRequest).toHaveBeenCalledWith("/api/inspections/drafts/insp-1", {
      method: "DELETE",
    })
  })

  test("discards server-only drafts when local row is missing", async () => {
    const database = {
      execute: vi.fn(async () => undefined),
      getOptional: vi.fn(async () => null),
      getAll: vi.fn(async () => []),
    }

    await discardDraftInspection({
      database: database as never,
      inspectionId: "insp-remote",
      artisanId: "artisan-1",
    })

    expect(apiRequest).toHaveBeenCalledWith(
      "/api/inspections/drafts/insp-remote",
      {
        method: "DELETE",
      }
    )
    expect(database.execute).not.toHaveBeenCalled()
  })

  test("rejects submitted inspections", async () => {
    const database = {
      execute: vi.fn(async () => undefined),
      getOptional: vi.fn(async () => ({
        ...inspectionRow,
        status: "SUBMITTED",
      })),
      getAll: vi.fn(async () => []),
    }

    await expect(
      discardDraftInspection({
        database: database as never,
        inspectionId: "insp-1",
        artisanId: "artisan-1",
      })
    ).rejects.toThrow(DiscardDraftInspectionError)
  })

  test("rejects drafts owned by another artisan", async () => {
    const database = {
      execute: vi.fn(async () => undefined),
      getOptional: vi.fn(async () => inspectionRow),
      getAll: vi.fn(async () => []),
    }

    await expect(
      discardDraftInspection({
        database: database as never,
        inspectionId: "insp-1",
        artisanId: "artisan-2",
      })
    ).rejects.toThrow(DiscardDraftInspectionError)
  })
})
