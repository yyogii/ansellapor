-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'TEKNISI');

-- CreateEnum
CREATE TYPE "Divisi" AS ENUM ('ELECTRICAL', 'CAGES', 'VENTILASI');

-- CreateEnum
CREATE TYPE "StatusBarang" AS ENUM ('KURANG', 'TERSEDIA', 'SELESAI');

-- CreateEnum
CREATE TYPE "StatusKendala" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');

-- CreateEnum
CREATE TYPE "KategoriPekerjaan" AS ENUM ('VENTILASI', 'ELECTRICAL', 'CAGES');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'TEKNISI',
    "divisi" "Divisi",
    "jabatan" TEXT,
    "noHp" TEXT,
    "alamat" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "keterangan" TEXT,
    "qty" INTEGER NOT NULL DEFAULT 1,
    "quotationNumber" TEXT NOT NULL,
    "targetHari" INTEGER NOT NULL,
    "lokasi" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Aktif',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MasterPekerjaan" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kategori" "KategoriPekerjaan" NOT NULL,
    "subKategori" TEXT,
    "namaTugas" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasterPekerjaan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaporanBarang" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "teknisiId" TEXT NOT NULL,
    "namaBarang" TEXT NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "fotoLampiran" TEXT,
    "tanggalPengajuan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "StatusBarang" NOT NULL DEFAULT 'KURANG',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaporanBarang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaporanKendala" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "teknisiId" TEXT NOT NULL,
    "lokasi" TEXT NOT NULL,
    "tanggalLaporan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "catatanKendala" TEXT NOT NULL,
    "status" "StatusKendala" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaporanKendala_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaporanHarian" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "teknisiId" TEXT NOT NULL,
    "tanggalLaporan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "jamKerja" DOUBLE PRECISION NOT NULL,
    "jumlahTenagaBantu" INTEGER NOT NULL DEFAULT 0,
    "laporanKendala" TEXT,
    "fotoDokumentasi" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaporanHarian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetailLaporanPekerjaan" (
    "id" TEXT NOT NULL,
    "laporanHarianId" TEXT NOT NULL,
    "masterPekerjaanId" TEXT NOT NULL,
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "DetailLaporanPekerjaan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Project_quotationNumber_key" ON "Project"("quotationNumber");

-- AddForeignKey
ALTER TABLE "MasterPekerjaan" ADD CONSTRAINT "MasterPekerjaan_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaporanBarang" ADD CONSTRAINT "LaporanBarang_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaporanBarang" ADD CONSTRAINT "LaporanBarang_teknisiId_fkey" FOREIGN KEY ("teknisiId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaporanKendala" ADD CONSTRAINT "LaporanKendala_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaporanKendala" ADD CONSTRAINT "LaporanKendala_teknisiId_fkey" FOREIGN KEY ("teknisiId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaporanHarian" ADD CONSTRAINT "LaporanHarian_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaporanHarian" ADD CONSTRAINT "LaporanHarian_teknisiId_fkey" FOREIGN KEY ("teknisiId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailLaporanPekerjaan" ADD CONSTRAINT "DetailLaporanPekerjaan_laporanHarianId_fkey" FOREIGN KEY ("laporanHarianId") REFERENCES "LaporanHarian"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetailLaporanPekerjaan" ADD CONSTRAINT "DetailLaporanPekerjaan_masterPekerjaanId_fkey" FOREIGN KEY ("masterPekerjaanId") REFERENCES "MasterPekerjaan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
