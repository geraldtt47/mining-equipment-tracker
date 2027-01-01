import type {
  AbstractPowerSyncDatabase,
  PowerSyncBackendConnector,
  PowerSyncCredentials,
  PowerSyncDatabase,
} from "@powersync/web"

import { sortPowerSyncCrudOperations } from "./crud-upload-order"
import {
  hydratePartialInspectionItemOps,
  prependMissingInspectionHeaders,
} from "./inspection-crud-batch"
import {
  isForeignInspectionUploadError,
  parseForeignUploadErrorRecords,
  purgePendingCrudRecords,
  splitCrudByArtisanOwnership,
} from "./inspection-crud-ownership"
import {
  isPrematureSubmitUploadError,
  parseInspectionIdFromUploadError,
  recoverPrematureSubmitUpload,
} from "./inspection-repo"
import { postPowerSyncCrud } from "./powersync-upload-http"
import { setPowerSyncEndpoint } from "./sync-endpoint.ts"
import { resolvePowerSyncUploadActor } from "./upload-actor"

export class ConmonBackendConnector implements PowerSyncBackendConnector {
  async fetchCredentials(): Promise<PowerSyncCredentials> {
    const response = await fetch("/api/powersync/token", {
      credentials: "include",
    })

    if (!response.ok) {
      throw new Error("Failed to fetch PowerSync token")
    }

    const payload = (await response.json()) as {
      token: string
      endpoint: string
    }

    const endpoint =
      payload.endpoint ||
      (import.meta.env.VITE_POWERSYNC_URL as string | undefined) ||
      "http://localhost:8080"

    setPowerSyncEndpoint(endpoint)

    return {
      endpoint,
      token: payload.token,
    }
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const transaction = await database.getNextCrudTransaction()
    if (!transaction) {
      return
    }

    const artisanId = await resolvePowerSyncUploadActor()
    if (!artisanId) {
      // Session may still be hydrating; leave CRUD queued for the next drain.
      return
    }

    const transactionCrud = await hydratePartialInspectionItemOps(
      database as PowerSyncDatabase,
      transaction.crud.map((operation) => ({
        op: operation.op,
        type: operation.table,
        id: operation.id,
        opData: operation.opData,
      }))
    )

    const { owned, foreign } = await splitCrudByArtisanOwnership(
      database as PowerSyncDatabase,
      transactionCrud,
      artisanId
    )

    if (foreign.length > 0) {
      await purgePendingCrudRecords(
        database as PowerSyncDatabase,
        foreign.map((operation) => ({ type: operation.type, id: operation.id }))
      )
    }

    if (owned.length === 0) {
      await transaction.complete()
      return
    }

    const crudWithHeaders = await prependMissingInspectionHeaders(
      database as PowerSyncDatabase,
      owned,
      artisanId
    )
    const sortedCrud = sortPowerSyncCrudOperations(crudWithHeaders)

    let uploadErrors: string | null = null
    try {
      const payload = await postPowerSyncCrud(sortedCrud)
      uploadErrors =
        payload.errors && payload.errors.length > 0
          ? payload.errors.join("; ")
          : null
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error("PowerSync upload failed")
    }

    if (uploadErrors) {
      const errorMessage = uploadErrors

      if (isForeignInspectionUploadError(errorMessage)) {
        const foreignRecords = parseForeignUploadErrorRecords(errorMessage)
        if (foreignRecords.length > 0) {
          await purgePendingCrudRecords(
            database as PowerSyncDatabase,
            foreignRecords
          )
          await transaction.complete()
          return
        }
      }

      if (isPrematureSubmitUploadError(errorMessage)) {
        const inspectionId = parseInspectionIdFromUploadError(errorMessage)
        if (
          inspectionId &&
          (await recoverPrematureSubmitUpload(
            database as PowerSyncDatabase,
            inspectionId
          ))
        ) {
          console.warn(
            "Reverted premature SUBMITTED upload for inspection",
            inspectionId
          )
          await transaction.complete()
          return
        }
      }

      throw new Error(errorMessage)
    }

    await transaction.complete()
  }
}
