-- CreateEnum
CREATE TYPE "AiKnowledgeCategory" AS ENUM ('SITE_ROSTER', 'CELL_ASSIGNMENT');

-- CreateTable
CREATE TABLE "AiKnowledgeChunk" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "category" "AiKnowledgeCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sourceKey" TEXT NOT NULL,
    "embedding" vector(1536),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AiKnowledgeChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiKnowledgeChunk_organizationId_idx" ON "AiKnowledgeChunk"("organizationId");

-- CreateIndex
CREATE INDEX "AiKnowledgeChunk_organizationId_category_idx" ON "AiKnowledgeChunk"("organizationId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "AiKnowledgeChunk_organizationId_sourceKey_key" ON "AiKnowledgeChunk"("organizationId", "sourceKey");

-- AddForeignKey
ALTER TABLE "AiKnowledgeChunk" ADD CONSTRAINT "AiKnowledgeChunk_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
