CREATE TABLE "resumes" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "storedFilename" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resumes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "resumes_candidateId_key" ON "resumes"("candidateId");

ALTER TABLE "resumes"
ADD CONSTRAINT "resumes_candidateId_fkey"
FOREIGN KEY ("candidateId") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
