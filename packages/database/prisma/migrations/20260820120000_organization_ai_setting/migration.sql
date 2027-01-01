-- CreateEnum
CREATE TYPE "VectorizationStatus" AS ENUM ('IDLE', 'QUEUED', 'PROCESSING', 'COMPLETED');

-- CreateTable
CREATE TABLE "OrganizationAiSetting" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "aiEnabled" BOOLEAN NOT NULL DEFAULT false,
    "vectorizationStatus" "VectorizationStatus" NOT NULL DEFAULT 'IDLE',
    "lastVectorizedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OrganizationAiSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrganizationAiSetting_organizationId_key" ON "OrganizationAiSetting"("organizationId");

-- AddForeignKey
ALTER TABLE "OrganizationAiSetting" ADD CONSTRAINT "OrganizationAiSetting_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
