"use server";

import { db } from "@/lib/db";
import { redirect } from "next/navigation";

export interface CreateProjectActionResult {
  ok: false;
  error: string;
  missingDates?: string[];
}

function isValidWhatsAppUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === "chat.whatsapp.com" ||
      host === "whatsapp.com" ||
      host === "www.whatsapp.com" ||
      host === "wa.me"
    );
  } catch {
    return false;
  }
}

export async function createProjectAction(
  formData: FormData,
): Promise<CreateProjectActionResult | never> {
  const nama = ((formData.get("nama") as string | null) ?? "").trim();
  const lokasi = ((formData.get("lokasi") as string | null) ?? "").trim();
  const lokasiDetail = (
    (formData.get("lokasiDetail") as string | null) ?? ""
  ).trim();
  const tipe = ((formData.get("tipe") as string | null) ?? "").trim();
  const keterangan = (
    (formData.get("keterangan") as string | null) ?? ""
  ).trim();
  const qtyStr = ((formData.get("qty") as string | null) ?? "").trim();
  const quotationNumber = (
    (formData.get("quotationNumber") as string | null) ?? ""
  ).trim();
  const targetSelesaiStr = (
    (formData.get("targetSelesai") as string | null) ?? ""
  ).trim();
  const whatsappGroupUrlRaw = (
    (formData.get("whatsappGroupUrl") as string | null) ?? ""
  ).trim();
  const whatsappGroupUrl =
    whatsappGroupUrlRaw.length > 0 ? whatsappGroupUrlRaw : null;

  if (
    !nama ||
    !lokasi ||
    !quotationNumber ||
    !targetSelesaiStr ||
    !tipe ||
    !qtyStr
  ) {
    return {
      ok: false,
      error:
        "Field wajib (Nama, Lokasi, Quotation, Target, Tipe Project, Kuantitas) harus diisi!",
    };
  }

  if (whatsappGroupUrl && !isValidWhatsAppUrl(whatsappGroupUrl)) {
    return {
      ok: false,
      error:
        "Link Grup WhatsApp harus berupa URL https://chat.whatsapp.com/, https://whatsapp.com/, atau https://wa.me/",
    };
  }

  // Validasi "Mulai Tanggal" untuk setiap kategori yang dicentang
  const selectedKategoriList = formData.getAll("pekerjaan") as string[];
  const missingDates: string[] = [];

  for (const item of selectedKategoriList) {
    const tanggalMulaiPekerjaan = (
      (formData.get(`tanggal_mulai_${item}`) as string | null) ?? ""
    ).trim();

    if (!tanggalMulaiPekerjaan) {
      missingDates.push(item);
    }
  }

  if (missingDates.length > 0) {
    return {
      ok: false,
      error:
        "Ada kategori pekerjaan yang dicentang tetapi kolom Mulai Tanggal masih kosong.",
      missingDates,
    };
  }

  const targetDate = new Date(targetSelesaiStr);
  const today = new Date();
  const diffTime = Math.abs(targetDate.getTime() - today.getTime());
  const targetHariGlobal = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

  const newProject = await db.project.create({
    data: {
      nama,
      lokasi,
      lokasiDetail,
      tipe,
      keterangan,
      qty: qtyStr,
      quotationNumber,
      targetHari: targetHariGlobal,
      status: "Aktif",
      whatsappGroupUrl,
    },
  });

  if (selectedKategoriList.length > 0) {
    for (const item of selectedKategoriList) {
      const targetHariPekerjaanStr = formData.get(
        `target_hari_${item}`,
      ) as string;
      const tanggalMulaiPekerjaan = formData.get(
        `tanggal_mulai_${item}`,
      ) as string;

      const targetHariPekerjaan = parseInt(targetHariPekerjaanStr, 10) || 1;
      const tanggalMulai = tanggalMulaiPekerjaan
        ? new Date(tanggalMulaiPekerjaan)
        : null;

      let globalTasks: any[] = [];

      if (item === "CAGES") {
        globalTasks = await db.masterPekerjaanGlobal.findMany({
          where: { kategori: "CAGES" },
        });
      } else if (item === "ELECTRICAL") {
        globalTasks = await db.masterPekerjaanGlobal.findMany({
          where: { kategori: "ELECTRICAL" },
        });
      } else if (item.startsWith("VENTILASI_")) {
        const subKatKey = item.replace("VENTILASI_", "");
        let dbSubKat = "";
        if (subKatKey === "KIPAS") dbSubKat = "Kipas";
        else if (subKatKey === "COOLINGPAD") dbSubKat = "Cooling Pad";
        else if (subKatKey === "CURTAIN") dbSubKat = "Curtain";
        else if (subKatKey === "DEFLECTOR") dbSubKat = "Deflector";

        globalTasks = await db.masterPekerjaanGlobal.findMany({
          where: {
            kategori: "VENTILASI",
            subKategori: { contains: dbSubKat, mode: "insensitive" },
          },
        });
      }

      if (globalTasks.length > 0) {
        const projectTasksData = globalTasks.map((task) => ({
          projectId: newProject.id,
          kategori: task.kategori,
          subKategori: task.subKategori,
          namaTugas: task.namaTugas,
          targetHari: targetHariPekerjaan,
          tanggalMulai: tanggalMulai,
        }));

        await db.masterPekerjaanProject.createMany({
          data: projectTasksData,
        });
      }
    }
  }

  const teknisiCages = formData.getAll("teknisi_cages") as string[];
  const teknisiVentilasi = formData.getAll("teknisi_ventilasi") as string[];
  const teknisiElectrical = formData.getAll("teknisi_electrical") as string[];

  const allAssignedIds = new Set<string>();

  const assignTechnician = async (
    teknisiIds: string[],
    divisi: "CAGES" | "VENTILASI" | "ELECTRICAL",
    maxLimit: number,
  ) => {
    const limitedIds = teknisiIds.slice(0, maxLimit);
    for (const teknisiId of limitedIds) {
      if (teknisiId && !allAssignedIds.has(teknisiId)) {
        allAssignedIds.add(teknisiId);
        await db.projectTechnician.create({
          data: {
            projectId: newProject.id,
            teknisiId,
            divisi,
          },
        });
      }
    }
  };

  await assignTechnician(teknisiCages, "CAGES", 3);
  await assignTechnician(teknisiVentilasi, "VENTILASI", 2);
  await assignTechnician(teknisiElectrical, "ELECTRICAL", 2);

  redirect(
    "/admin/project?success=" +
      encodeURIComponent("Project baru berhasil didaftarkan!"),
  );
}
