import { db } from "@/lib/db";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import TambahProjectFormClient, {
  type ActiveTeknisiProjectInfo,
  type CustomKategoriModulOption,
  type DivisiKey,
} from "./TambahProjectFormClient";

export const dynamic = "force-dynamic";

function parseCustomCategoryLabel(
  subKategori: string | null | undefined,
): string | null {
  if (!subKategori) return null;
  const clean = subKategori.trim().toUpperCase();
  if (!clean.startsWith("CAT:")) return null;
  const parts = clean.split(":").filter(Boolean);
  return parts[1] || null;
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

export default async function TambahProjectPage({
  searchParams,
}: {
  searchParams?: Promise<{ error?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const errorMessage = resolvedSearchParams?.error;

  const teknisiList = await db.user.findMany({
    where: { role: "TEKNISI" },
    select: { id: true, nama: true, divisi: true },
    orderBy: { nama: "asc" },
  });

  const teknisiCagesList = teknisiList.filter((t) => t.divisi === "CAGES");
  const teknisiVentilasiList = teknisiList.filter(
    (t) => t.divisi === "VENTILASI",
  );
  const teknisiElectricalList = teknisiList.filter(
    (t) => t.divisi === "ELECTRICAL",
  );

  // Ambil kategori pekerjaan baru + keterkaitan tim teknisinya dari Master Pekerjaan Global
  let customKategoriItems: CustomKategoriModulOption[] = [];
  try {
    const masterRows = await db.masterPekerjaanGlobal.findMany({
      where: {
        subKategori: { startsWith: "CAT:" },
      },
      select: { kategori: true, subKategori: true },
    });

    const groupedMap = new Map<
      string,
      { taskCount: number; baseDivisi: DivisiKey }
    >();

    for (const row of masterRows) {
      const label = parseCustomCategoryLabel(row.subKategori);
      if (!label) continue;
      const divisi = toDivisiKey(row.kategori);
      const prev = groupedMap.get(label);
      groupedMap.set(label, {
        taskCount: (prev?.taskCount ?? 0) + 1,
        baseDivisi: prev?.baseDivisi ?? divisi,
      });
    }

    customKategoriItems = Array.from(groupedMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([label, info]) => ({
        id: `CUSTOM:${label}`,
        label,
        desc: `Master pekerjaan (${info.taskCount} tugas)`,
        taskCount: info.taskCount,
        baseDivisi: info.baseDivisi,
      }));
  } catch (err) {
    console.error("Gagal memuat kategori master tambahan:", err);
  }

  // Ambil info project aktif dari tabel join ProjectTechnician untuk mengunci teknisi
  const activeProjectByTeknisi: Record<string, ActiveTeknisiProjectInfo> = {};
  try {
    const assignments = await db.projectTechnician.findMany({
      where: {
        project: {
          status: {
            notIn: ["Selesai", "SELESAI", "Completed", "Dibatalkan", "Batal"],
          },
        },
      },
      select: {
        teknisiId: true,
        project: {
          select: { id: true, nama: true, status: true },
        },
      },
      orderBy: { project: { createdAt: "desc" } },
    });

    for (const row of assignments) {
      const teknisiId = String(row.teknisiId || "").trim();
      if (!teknisiId) continue;
      if (!activeProjectByTeknisi[teknisiId]) {
        activeProjectByTeknisi[teknisiId] = {
          projectId: row.project.id,
          projectNama: row.project.nama,
          status: row.project.status,
        };
      }
    }
  } catch (err) {
    console.error("Gagal memuat project aktif teknisi:", err);
  }

  const tipeProjectOptions = [
    "Layer A Open",
    "Layer A Closed",
    "Layer H Closed",
    "Pullet H Closed",
    "Broiler Cages H Closed",
    "Broiler Flooring",
    "United Ivory",
    "Egg Grader",
    "Compost Turner",
    "Compost Tank 120",
    "Feedmill",
    "Optibreaker",
  ];

  const kuantitasOptions = [
    "1R 3T",
    "1R 5T",
    "1R 6T",
    "2R 3T",
    "2R 4T",
    "2R 6T",
    "3R 3T",
    "3R 4T",
    "3R 5T",
    "4R 4T",
    "4R 5T",
    "1H 2F",
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 font-sans">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25">
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-5">
            <Link
              href="/admin/project"
              className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 transition-all text-white backdrop-blur-md shadow-xs"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-2 rounded-full bg-rose-950/60 px-3.5 py-1 text-xs font-semibold text-rose-300 backdrop-blur-md border border-rose-900/50 shadow-xs">
                Formulir Data Baru
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl text-white">
                Tambah Project Baru
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl font-medium leading-relaxed">
                Pendaftaran project baru, sub-pekerjaan spesifik, target waktu
                pengerjaan, dan alokasi tim teknisi lapangan.
              </p>
            </div>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
      </div>

      <TambahProjectFormClient
        teknisiCagesList={teknisiCagesList}
        teknisiVentilasiList={teknisiVentilasiList}
        teknisiElectricalList={teknisiElectricalList}
        tipeProjectOptions={tipeProjectOptions}
        kuantitasOptions={kuantitasOptions}
        customKategoriItems={customKategoriItems}
        activeProjectByTeknisi={activeProjectByTeknisi}
        initialError={errorMessage}
      />
    </div>
  );
}
