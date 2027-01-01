-- AlterTable
ALTER TABLE "User" ADD COLUMN "canCreateSites" BOOLEAN NOT NULL DEFAULT false;

-- CreateEnum
CREATE TYPE "CellType" AS ENUM ('STANDARD', 'MECHANICAL', 'PNEUMATIC');

-- CreateTable
CREATE TABLE "Site" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Section" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "siteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FlotationCell" (
    "id" TEXT NOT NULL,
    "cellNumber" TEXT NOT NULL,
    "cellType" "CellType" NOT NULL DEFAULT 'STANDARD',
    "description" TEXT,
    "imageUrl" TEXT,
    "sectionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FlotationCell_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComponentTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "siteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ComponentTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserSiteAssignment" (
    "id" TEXT NOT NULL,
    "scopeKey" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "sectionId" TEXT,
    "cellId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSiteAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Site_organizationId_slug_key" ON "Site"("organizationId", "slug");

-- CreateIndex
CREATE INDEX "Site_organizationId_idx" ON "Site"("organizationId");

-- CreateIndex
CREATE INDEX "Section_siteId_idx" ON "Section"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "FlotationCell_sectionId_cellNumber_key" ON "FlotationCell"("sectionId", "cellNumber");

-- CreateIndex
CREATE INDEX "FlotationCell_sectionId_idx" ON "FlotationCell"("sectionId");

-- CreateIndex
CREATE UNIQUE INDEX "ComponentTemplate_siteId_name_key" ON "ComponentTemplate"("siteId", "name");

-- CreateIndex
CREATE INDEX "ComponentTemplate_siteId_idx" ON "ComponentTemplate"("siteId");

-- CreateIndex
CREATE UNIQUE INDEX "UserSiteAssignment_scopeKey_key" ON "UserSiteAssignment"("scopeKey");

-- CreateIndex
CREATE INDEX "UserSiteAssignment_userId_idx" ON "UserSiteAssignment"("userId");

-- CreateIndex
CREATE INDEX "UserSiteAssignment_siteId_idx" ON "UserSiteAssignment"("siteId");

-- CreateIndex
CREATE INDEX "UserSiteAssignment_sectionId_idx" ON "UserSiteAssignment"("sectionId");

-- CreateIndex
CREATE INDEX "UserSiteAssignment_cellId_idx" ON "UserSiteAssignment"("cellId");

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FlotationCell" ADD CONSTRAINT "FlotationCell_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComponentTemplate" ADD CONSTRAINT "ComponentTemplate_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSiteAssignment" ADD CONSTRAINT "UserSiteAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSiteAssignment" ADD CONSTRAINT "UserSiteAssignment_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSiteAssignment" ADD CONSTRAINT "UserSiteAssignment_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserSiteAssignment" ADD CONSTRAINT "UserSiteAssignment_cellId_fkey" FOREIGN KEY ("cellId") REFERENCES "FlotationCell"("id") ON DELETE CASCADE ON UPDATE CASCADE;
