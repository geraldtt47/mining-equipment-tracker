-- CreateTable
CREATE TABLE "SiteNotificationSetting" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "criticalInspection" BOOLEAN NOT NULL DEFAULT true,
    "breakdownSubmitted" BOOLEAN NOT NULL DEFAULT true,
    "everyInspection" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteNotificationSetting_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteNotificationSetting_siteId_key" ON "SiteNotificationSetting"("siteId");

-- AddForeignKey
ALTER TABLE "SiteNotificationSetting" ADD CONSTRAINT "SiteNotificationSetting_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill defaults for existing sites
INSERT INTO "SiteNotificationSetting" ("id", "siteId", "criticalInspection", "breakdownSubmitted", "everyInspection", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, "id", true, true, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "Site"
WHERE "id" NOT IN (SELECT "siteId" FROM "SiteNotificationSetting");
