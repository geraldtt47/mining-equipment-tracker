-- Denormalize organizationId for PowerSync hierarchy and inspection scoping.

ALTER TABLE "Section" ADD COLUMN "organizationId" TEXT;

UPDATE "Section" AS section
SET "organizationId" = site."organizationId"
FROM "Site" AS site
WHERE section."siteId" = site.id;

ALTER TABLE "Section" ALTER COLUMN "organizationId" SET NOT NULL;

CREATE INDEX "Section_organizationId_idx" ON "Section"("organizationId");

ALTER TABLE "Inspection" ADD COLUMN "organizationId" TEXT;

UPDATE "Inspection" AS inspection
SET "organizationId" = site."organizationId"
FROM "FlotationCell" AS cell
JOIN "Section" AS section ON cell."sectionId" = section.id
JOIN "Site" AS site ON section."siteId" = site.id
WHERE inspection."cellId" = cell.id;

ALTER TABLE "Inspection" ALTER COLUMN "organizationId" SET NOT NULL;

CREATE INDEX "Inspection_organizationId_idx" ON "Inspection"("organizationId");
CREATE INDEX "Inspection_organizationId_status_idx" ON "Inspection"("organizationId", status);

CREATE TABLE "UserSectionSync" (
    "userId" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSectionSync_pkey" PRIMARY KEY ("userId","sectionId")
);

CREATE INDEX "UserSectionSync_userId_idx" ON "UserSectionSync"("userId");
CREATE INDEX "UserSectionSync_siteId_idx" ON "UserSectionSync"("siteId");

ALTER TABLE "UserSectionSync" ADD CONSTRAINT "UserSectionSync_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserSectionSync" ADD CONSTRAINT "UserSectionSync_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "Section"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Expand existing site-level assignments into section sync grants.
INSERT INTO "UserSectionSync" ("userId", "sectionId", "siteId", "createdAt", "updatedAt")
SELECT assignment."userId", section.id, assignment."siteId", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "UserSiteAssignment" AS assignment
JOIN "Section" AS section ON section."siteId" = assignment."siteId"
WHERE assignment."sectionId" IS NULL
  AND assignment."cellId" IS NULL
ON CONFLICT ("userId", "sectionId") DO NOTHING;
