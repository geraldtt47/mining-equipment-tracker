-- CreateEnum
CREATE TYPE "InspectionPhotoPhase" AS ENUM ('BEFORE', 'AFTER');

-- AlterTable
ALTER TABLE "InspectionPhoto" ADD COLUMN "phase" "InspectionPhotoPhase" NOT NULL DEFAULT 'BEFORE';

-- CreateIndex
CREATE INDEX "InspectionPhoto_inspectionId_componentId_phase_idx" ON "InspectionPhoto"("inspectionId", "componentId", "phase");
