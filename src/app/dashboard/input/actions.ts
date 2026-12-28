"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { notifyAllAdmins } from "@/lib/notification";

export interface SubmitLaporanWaData {
  whatsappGroupUrl: string | null;
  projectNama: string;
  fotoUrls?: string[];
  waPayload: {
    divisi: string | null;
    tanggalLaporan: string;
    jumlahTenagaBantu: number;
    pekerjaan: string[];
  };
}

export type SubmitLaporanResult =
  | ({ success: true } & SubmitLaporanWaData)
  | { success: false; error: string };

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function runner() {
    while (nextIndex < items.length) {
      const currentIndex = nextIndex++;
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    runner(),
  );
  await Promise.all(workers);
  return results;
}

export async function submitLaporanHarian(
  formData: FormData,
): Promise<SubmitLaporanResult> {
  try {
    const session = await getSession();
    if (!session) {
      return { success: false, error: "Unauthorized: Sesi login tidak valid." };
    }

    const sessionData = session as any;
    const userId = sessionData.id || sessionData.userId || sessionData.sub;

    if (!userId) {
      return {
        success: false,
        error: "Sesi pengguna tidak valid, silakan login ulang.",
      };
    }

    const projectId = (formData.get("projectId") as string)?.trim();
    const tanggal = (formData.get("tanggal") as string)?.trim();

    const jamKerjaInput = formData.get("jamKerja");
    const jamKerja = jamKerjaInput ? parseFloat(jamKerjaInput as string) : 8.0;

    const helperInput = formData.get("jumlahHelper");
    const jumlahTenagaBantu = helperInput
      ? parseInt(helperInput as string, 10)
      : 0;

    const laporanKendala = (formData.get("kendala") as string) || null;
    const catatanHarian = (formData.get("catatanHarian") as string) || null;
    const rawPekerjaanIds = formData.getAll("pekerjaanIds") as string[];

    if (!projectId || !tanggal) {
      return {
        success: false,
        error: "Project dan Tanggal Laporan wajib diisi!",
      };
    }

    const tanggalLaporanDate = new Date(tanggal);
    if (Number.isNaN(tanggalLaporanDate.getTime())) {
      return {
        success: false,
        error: "Format Tanggal Laporan tidak valid!",
      };
    }

    // --- VALIDASI TANGGAL GANDA ---
    const existingReport = await db.laporanHarian.findFirst({
      where: {
        projectId,
        teknisiId: userId,
        tanggalLaporan: tanggalLaporanDate,
      },
      select: { id: true },
    });

    if (existingReport) {
      return {
        success: false,
        error: "Anda telah Mengirim Laporan untuk Hari ini",
      };
    }

    // --- SIAPKAN DETAIL PEKERJAAN DI LUAR TRANSAKSI ---
    const uniquePekerjaanIds = Array.from(
      new Set(rawPekerjaanIds.map((id) => id?.trim()).filter(Boolean)),
    );

    let detailRows: {
      masterPekerjaanId: string;
      isCompleted: boolean;
    }[] = [];

    if (uniquePekerjaanIds.length > 0) {
      const validMasterItems = await db.masterPekerjaanProject.findMany({
        where: {
          projectId,
          id: { in: uniquePekerjaanIds },
        },
        select: { id: true },
      });

      const validIdSet = new Set(validMasterItems.map((item) => item.id));
      const invalidIds = uniquePekerjaanIds.filter((id) => !validIdSet.has(id));

      if (invalidIds.length > 0) {
        return {
          success: false,
          error: "Terdapat item pekerjaan yang tidak sesuai dengan project.",
        };
      }

      detailRows = uniquePekerjaanIds.map((masterPekerjaanId) => {
        const statusPilihan =
          (formData.get(`status_${masterPekerjaanId}`) as string) ||
          "SEDANG_DIKERJAKAN";

        return {
          masterPekerjaanId,
          isCompleted: statusPilihan === "SELESAI",
        };
      });
    }

    // --- PROSES UPLOAD MULTI-FOTO CLOUDINARY ---
    const rawFotos = (formData.getAll("fotoDokumentasi") as File[]).filter(
      (f) => f && typeof f.size === "number" && f.size > 0,
    );

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const uploadPreset =
      process.env.CLOUDINARY_UPLOAD_PRESET?.trim() ||
      process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET?.trim() ||
      "laporan_foto";

    let uploadedUrls: string[] = [];

    if (rawFotos.length > 0) {
      if (!cloudName) {
        return {
          success: false,
          error:
            "Konfigurasi Cloudinary (CLOUDINARY_CLOUD_NAME) belum diatur di server.",
        };
      }

      for (const foto of rawFotos) {
        if (!foto.type || !foto.type.startsWith("image/")) {
          return {
            success: false,
            error: `File "${foto.name || "dokumentasi"}" harus berupa gambar!`,
          };
        }
      }

      uploadedUrls = await runWithConcurrency(rawFotos, 3, async (foto) => {
        const normalizedMime =
          foto.type === "image/jpg" ? "image/jpeg" : foto.type;
        const arrayBuffer = await foto.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const fileBase64 = `data:${normalizedMime};base64,${buffer.toString("base64")}`;

        const dataUpload = new FormData();
        dataUpload.append("file", fileBase64);
        dataUpload.append("upload_preset", uploadPreset);
        dataUpload.append("folder", "laporan_foto");

        const uploadResponse = await fetch(
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
          {
            method: "POST",
            body: dataUpload,
          },
        );

        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok || !uploadResult.secure_url) {
          throw new Error(
            uploadResult.error?.message ||
              `Gagal mengunggah foto "${foto.name || "dokumentasi"}" ke Cloudinary.`,
          );
        }

        return String(uploadResult.secure_url);
      });
    }

    const fotoDokumentasi =
      uploadedUrls.length > 0 ? uploadedUrls.join(",") : null;

    // --- SIMPAN LAPORAN + BATCH DETAIL ---
    const laporanBaru = await db.laporanHarian.create({
      data: {
        projectId,
        teknisiId: userId,
        tanggalLaporan: tanggalLaporanDate,
        jamKerja: Number.isNaN(jamKerja) ? 8.0 : jamKerja,
        jumlahTenagaBantu: Number.isNaN(jumlahTenagaBantu)
          ? 0
          : jumlahTenagaBantu,
        laporanKendala,
        catatanHarian,
        fotoDokumentasi,
        ...(detailRows.length > 0
          ? {
              detailPekerjaan: {
                createMany: {
                  data: detailRows,
                  skipDuplicates: true,
                },
              },
            }
          : {}),
      },
      select: { id: true },
    });

    // --- AMBIL INFO PROJECT, USER & DETAIL UNTUK TEMPLATE WA ---
    const [projectInfo, currentUser, submittedDetails] = await Promise.all([
      db.project.findUnique({
        where: { id: projectId },
        select: { nama: true, whatsappGroupUrl: true },
      }),
      db.user.findUnique({
        where: { id: userId },
        select: { nama: true, divisi: true },
      }),
      db.detailLaporanPekerjaan.findMany({
        where: { laporanHarianId: laporanBaru.id },
        include: { masterPekerjaan: true },
      }),
    ]);

    const pekerjaanList = submittedDetails
      .map((d) => {
        const namaTugas = d.masterPekerjaan?.namaTugas?.trim();
        if (!namaTugas) return null;
        return d.isCompleted ? `${namaTugas} (Selesai)` : namaTugas;
      })
      .filter((item): item is string => Boolean(item));

    if (pekerjaanList.length === 0 && catatanHarian?.trim()) {
      pekerjaanList.push(catatanHarian.trim());
    }

    // --- LOGIKA NOTIFIKASI ADMIN ---
    try {
      const completedInThisReport = submittedDetails.filter(
        (d) => d.isCompleted,
      );

      if (completedInThisReport.length > 0 && currentUser?.divisi) {
        const divisiTeknisi = currentUser.divisi;

        const [allDivisiTasks, allCompletedReportsForDivisi] =
          await Promise.all([
            db.masterPekerjaanProject.findMany({
              where: { projectId, kategori: divisiTeknisi as any },
              select: { id: true },
            }),
            db.detailLaporanPekerjaan.findMany({
              where: {
                isCompleted: true,
                masterPekerjaan: { projectId, kategori: divisiTeknisi as any },
              },
              select: { masterPekerjaanId: true },
            }),
          ]);

        const completedDivisiIds = new Set(
          allCompletedReportsForDivisi.map((d) => d.masterPekerjaanId),
        );
        const isDivisiComplete =
          allDivisiTasks.length > 0 &&
          allDivisiTasks.every((t) => completedDivisiIds.has(t.id));

        if (isDivisiComplete) {
          await notifyAllAdmins({
            title: `Divisi ${divisiTeknisi} Selesai!`,
            message: `Teknisi ${currentUser.nama} telah merampungkan seluruh pekerjaan untuk divisi ${divisiTeknisi} pada project ini.`,
            link: "/admin/project",
          });
        }
      }

      const [allProjectTasks, allCompletedProjectDetails] = await Promise.all([
        db.masterPekerjaanProject.findMany({
          where: { projectId },
          select: { id: true },
        }),
        db.detailLaporanPekerjaan.findMany({
          where: {
            isCompleted: true,
            masterPekerjaan: { projectId },
          },
          select: { masterPekerjaanId: true },
        }),
      ]);

      const completedProjectTaskIds = new Set(
        allCompletedProjectDetails.map((d) => d.masterPekerjaanId),
      );
      const isWholeProjectComplete =
        allProjectTasks.length > 0 &&
        allProjectTasks.every((t) => completedProjectTaskIds.has(t.id));

      if (isWholeProjectComplete) {
        const projectName = projectInfo?.nama || "Project";

        await notifyAllAdmins({
          title: "Project Selesai Sepenuhnya!",
          message: `Seluruh pekerjaan pada project "${projectName}" telah 100% selesai dikerjakan oleh tim teknisi.`,
          link: "/admin/project",
        });
      }
    } catch (notifErr) {
      console.error("Gagal memproses notifikasi progres selesai:", notifErr);
    }

    revalidatePath("/dashboard");
    revalidatePath("/dashboard/history");
    revalidatePath("/dashboard/input");

    const waData: SubmitLaporanWaData = {
      whatsappGroupUrl: projectInfo?.whatsappGroupUrl ?? null,
      projectNama: projectInfo?.nama || "Project",
      fotoUrls: uploadedUrls,
      waPayload: {
        divisi: currentUser?.divisi ? String(currentUser.divisi) : null,
        tanggalLaporan: tanggal,
        jumlahTenagaBantu: Number.isNaN(jumlahTenagaBantu)
          ? 0
          : jumlahTenagaBantu,
        pekerjaan: pekerjaanList,
      },
    };

    return {
      success: true,
      ...waData,
    };
  } catch (error: any) {
    console.error("Gagal menyimpan laporan harian:", error);
    return {
      success: false,
      error: error?.message || "Terjadi kesalahan saat menyimpan laporan.",
    };
  }
}
