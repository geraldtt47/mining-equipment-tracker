-- Site archive support
ALTER TABLE "Site" ADD COLUMN "archivedAt" TIMESTAMP(3);

-- AI model config and vectorization progress
ALTER TABLE "OrganizationAiSetting" ADD COLUMN "analysisModel" TEXT NOT NULL DEFAULT 'gpt-5-nano';
ALTER TABLE "OrganizationAiSetting" ADD COLUMN "embeddingModel" TEXT NOT NULL DEFAULT 'text-embedding-3-small';
ALTER TABLE "OrganizationAiSetting" ADD COLUMN "vectorizationDone" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "OrganizationAiSetting" ADD COLUMN "vectorizationTotal" INTEGER;

-- New orgs default AI enabled
ALTER TABLE "OrganizationAiSetting" ALTER COLUMN "aiEnabled" SET DEFAULT true;
