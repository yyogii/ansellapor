"use server";

import { db } from "@/lib/db";

export interface CreateProjectFieldError {
  field: string;
  label: string;
}

export type CreateProjectActionResult =
  | {
      ok: true;
      redirectTo: string;
    }
  | {
      ok: false;
      error: string;
      missingFields?: CreateProjectFieldError[];
      missingDates?: string[];
    };

type DivisiKey = "CAGES" | "VENTILASI" | "ELECTRICAL";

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

function normalizeToken(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_")
    .replace(/[^A-Z0-9_:]/g, "");
}

function parseCustomCategory(raw: string): string | null {
  const clean = normalizeToken(raw);
  if (clean.startsWith("CUSTOM:")) {
    return clean.replace(/^CUSTOM:/, "").split(":")[0] || null;
  }
  return null;
}

function decodeGlobalSubCategory(subKategori: string | null | undefined): {
  isCustom: boolean;
  customName: string | null;
} {
  const clean = normalizeToken(subKategori);
  if (!clean.startsWith("CAT:")) {
    return { isCustom: false, customName: null };
  }
  const parts = clean.split(":").filter(Boolean);
  return { isCustom: true, customName: parts[1] || null };
}

function toDivisiKey(raw: string | null | undefined): DivisiKey {
  const upper = String(raw || "")
    .trim()
    .toUpperCase();
  if (upper === "CAGES" || upper === "VENTILASI" || upper === "ELECTRICAL") {
    return upper;
  }
  if (upper.includes("CAGE") || upper.includes("KANDANG")) return "CAGES";
  if (upper.includes("VENT") || upper.includes("KIPAS")) return "VENTILASI";
  return "ELECTRICAL";
}

export async function createProjectAction(
  formData: FormData,
): Promise<CreateProjectActionResult> {
  try {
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
    const whatsappGroupUrl = (
      (formData.get("whatsappGroupUrl") as string | null) ?? ""
    ).trim();

    const teknisiCages = (formData.getAll("teknisi_cages") as string[])
      .map((v) => v.trim())
      .filter(Boolean);
    const teknisiVentilasi = (formData.getAll("teknisi_ventilasi") as string[])
      .map((v) => v.trim())
      .filter(Boolean);
    const teknisiElectrical = (
      formData.getAll("teknisi_electrical") as string[]
    )
      .map((v) => v.trim())
      .filter(Boolean);

    const selectedKategoriList = (formData.getAll("pekerjaan") as string[])
      .map((v) => v.trim())
      .filter(Boolean);

    const allGlobalTasks = await db.masterPekerjaanGlobal.findMany();

    const requiredDivisiSet = new Set<DivisiKey>();
    for (const item of selectedKategoriList) {
      const customCategory = parseCustomCategory(item);
      if (customCategory) {
        const matched = allGlobalTasks.filter((t) => {
          const decoded = decodeGlobalSubCategory(t.subKategori);
          return decoded.isCustom && decoded.customName === customCategory;
        });
        if (matched.length > 0) {
          requiredDivisiSet.add(toDivisiKey(matched[0].kategori));
        } else {
          requiredDivisiSet.add("ELECTRICAL");
        }
      } else if (item === "CAGES") {
        requiredDivisiSet.add("CAGES");
      } else if (item === "ELECTRICAL") {
        requiredDivisiSet.add("ELECTRICAL");
      } else if (item.startsWith("VENTILASI_")) {
        requiredDivisiSet.add("VENTILASI");
      }
    }

    const missingFields: CreateProjectFieldError[] = [];
    if (!nama) missingFields.push({ field: "nama", label: "Nama Project" });
    if (!quotationNumber)
      missingFields.push({
        field: "quotationNumber",
        label: "Nomor Quotation",
      });
    if (!lokasi)
      missingFields.push({ field: "lokasi", label: "Lokasi Project" });
    if (!targetSelesaiStr)
      missingFields.push({
        field: "targetSelesai",
        label: "Target Selesai Global",
      });
    if (!tipe) missingFields.push({ field: "tipe", label: "Tipe Project" });
    if (!qtyStr) missingFields.push({ field: "qty", label: "Kuantitas (Qty)" });
    if (!lokasiDetail)
      missingFields.push({ field: "lokasiDetail", label: "Lokasi Detail" });
    if (!whatsappGroupUrl)
      missingFields.push({
        field: "whatsappGroupUrl",
        label: "Link Grup WhatsApp Project",
      });

    if (requiredDivisiSet.has("CAGES") && teknisiCages.length === 0)
      missingFields.push({ field: "teknisi_cages", label: "Teknisi Cages" });
    if (requiredDivisiSet.has("VENTILASI") && teknisiVentilasi.length === 0)
      missingFields.push({
        field: "teknisi_ventilasi",
        label: "Teknisi Ventilasi",
      });
    if (requiredDivisiSet.has("ELECTRICAL") && teknisiElectrical.length === 0)
      missingFields.push({
        field: "teknisi_electrical",
        label: "Teknisi Electrical",
      });

    if (missingFields.length > 0) {
      return {
        ok: false,
        error: "Masih ada kolom wajib yang belum diisi.",
        missingFields,
      };
    }

    if (selectedKategoriList.length === 0) {
      return {
        ok: false,
        error: "Pilih minimal satu Kategori & Modul Pekerjaan terlebih dahulu.",
      };
    }

    if (!isValidWhatsAppUrl(whatsappGroupUrl)) {
      return {
        ok: false,
        error:
          "Link Grup WhatsApp wajib berupa URL https://chat.whatsapp.com/, https://whatsapp.com/, atau https://wa.me/",
        missingFields: [
          {
            field: "whatsappGroupUrl",
            label: "Link Grup WhatsApp Project",
          },
        ],
      };
    }

    // Cek lock teknisi hanya untuk divisi yang aktif pada project ini
    const requestedTeknisiIds = Array.from(
      new Set([
        ...(requiredDivisiSet.has("CAGES") ? teknisiCages.slice(0, 3) : []),
        ...(requiredDivisiSet.has("VENTILASI")
          ? teknisiVentilasi.slice(0, 2)
          : []),
        ...(requiredDivisiSet.has("ELECTRICAL")
          ? teknisiElectrical.slice(0, 2)
          : []),
      ]),
    );

    if (requestedTeknisiIds.length > 0) {
      const activeAssignments = await db.projectTechnician.findMany({
        where: {
          teknisiId: { in: requestedTeknisiIds },
          project: {
            status: {
              notIn: ["Selesai", "SELESAI", "Completed", "Dibatalkan", "Batal"],
            },
          },
        },
        select: {
          teknisiId: true,
          project: { select: { nama: true } },
        },
      });

      if (activeAssignments.length > 0) {
        const conflicts = activeAssignments.map(
          (a) => `${a.teknisiId} (project: ${a.project.nama})`,
        );
        return {
          ok: false,
          error: `Ada teknisi yang terkunci karena sudah memiliki project aktif: ${conflicts.join(", ")}.`,
        };
      }
    }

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
          "Ada kategori pekerjaan yang dicentang tetapi Mulai Tanggal belum diisi.",
        missingDates,
      };
    }

    const targetDate = new Date(targetSelesaiStr);
    if (Number.isNaN(targetDate.getTime())) {
      return {
        ok: false,
        error: "Format Target Selesai Global tidak valid.",
        missingFields: [
          { field: "targetSelesai", label: "Target Selesai Global" },
        ],
      };
    }

    const today = new Date();
    const diffTime = Math.abs(targetDate.getTime() - today.getTime());
    const targetHariGlobal = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

    const newProject = await db.project.create({
      data: {
        nama,
        lokasi,
        lokasiDetail,
        tipe,
        keterangan: keterangan || null,
        qty: qtyStr,
        quotationNumber,
        targetHari: targetHariGlobal,
        status: "Aktif",
        whatsappGroupUrl,
      },
    });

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

      let matchedTasks: any[] = [];
      const customCategory = parseCustomCategory(item);

      if (customCategory) {
        matchedTasks = allGlobalTasks.filter((t) => {
          const decoded = decodeGlobalSubCategory(t.subKategori);
          return decoded.isCustom && decoded.customName === customCategory;
        });
      } else if (item === "CAGES") {
        matchedTasks = allGlobalTasks.filter(
          (t) =>
            t.kategori === "CAGES" &&
            !decodeGlobalSubCategory(t.subKategori).isCustom,
        );
      } else if (item === "ELECTRICAL") {
        matchedTasks = allGlobalTasks.filter(
          (t) =>
            t.kategori === "ELECTRICAL" &&
            !decodeGlobalSubCategory(t.subKategori).isCustom,
        );
      } else if (item.startsWith("VENTILASI_")) {
        const subKatKey = item.replace("VENTILASI_", "");
        let dbSubKat = "";
        if (subKatKey === "KIPAS") dbSubKat = "kipas";
        else if (subKatKey === "COOLINGPAD") dbSubKat = "cooling pad";
        else if (subKatKey === "CURTAIN") dbSubKat = "curtain";
        else if (subKatKey === "DEFLECTOR") dbSubKat = "deflector";

        matchedTasks = allGlobalTasks.filter(
          (t) =>
            t.kategori === "VENTILASI" &&
            !decodeGlobalSubCategory(t.subKategori).isCustom &&
            String(t.subKategori || "")
              .toLowerCase()
              .includes(dbSubKat),
        );
      }

      if (matchedTasks.length > 0) {
        await db.masterPekerjaanProject.createMany({
          data: matchedTasks.map((task) => ({
            projectId: newProject.id,
            kategori: task.kategori,
            subKategori: task.subKategori,
            namaTugas: task.namaTugas,
            targetHari: targetHariPekerjaan,
            tanggalMulai,
          })),
        });
      } else if (customCategory) {
        await db.masterPekerjaanProject.create({
          data: {
            projectId: newProject.id,
            kategori: "ELECTRICAL",
            subKategori: `CAT:${customCategory}`,
            namaTugas: customCategory.replace(/_/g, " "),
            targetHari: targetHariPekerjaan,
            tanggalMulai,
          },
        });
      }
    }

    const allAssignedIds = new Set<string>();
    const assignTechnician = async (
      teknisiIds: string[],
      divisi: DivisiKey,
      maxLimit: number,
    ) => {
      if (!requiredDivisiSet.has(divisi)) return;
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

    return {
      ok: true,
      redirectTo:
        "/admin/project?success=" +
        encodeURIComponent("Project baru berhasil didaftarkan!"),
    };
  } catch (error: any) {
    console.error("Gagal membuat project:", error);
    return {
      ok: false,
      error:
        error?.message ||
        "Terjadi kesalahan saat menyimpan project ke database.",
    };
  }
}
