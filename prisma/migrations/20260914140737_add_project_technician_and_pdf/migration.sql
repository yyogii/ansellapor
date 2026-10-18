/*
  Warnings:

  - Added the required column `divisi` to the `LaporanBarang` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "LaporanBarang" ADD COLUMN     "alasan" TEXT,
ADD COLUMN     "balasanAdmin" TEXT,
ADD COLUMN     "divisi" "Divisi" NOT NULL,
ADD COLUMN     "satuan" TEXT NOT NULL DEFAULT 'pcs';

-- AlterTable
ALTER TABLE "LaporanKendala" ADD COLUMN     "catatanAdmin" TEXT;

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "drawingPdfUrl" TEXT,
ADD COLUMN     "lokasiDetail" TEXT,
ADD COLUMN     "mplkPdfUrl" TEXT;

-- CreateTable
CREATE TABLE "ProjectTechnician" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "teknisiId" TEXT NOT NULL,
    "divisi" "Divisi" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectTechnician_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProjectTechnician_projectId_teknisiId_key" ON "ProjectTechnician"("projectId", "teknisiId");

-- AddForeignKey
ALTER TABLE "ProjectTechnician" ADD CONSTRAINT "ProjectTechnician_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectTechnician" ADD CONSTRAINT "ProjectTechnician_teknisiId_fkey" FOREIGN KEY ("teknisiId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
