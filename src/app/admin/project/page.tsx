import { db } from "@/lib/db";
import Link from "next/link";
import {
  Building2,
  Plus,
  Calendar,
  MapPin,
  Users,
  ArrowUpRight,
} from "lucide-react";
import DeleteProjectButton from "@/components/DeleteProjectButton";

const DIVISIONS = ["ELECTRICAL", "VENTILASI", "CAGES"] as const;

function normalize(value: unknown) {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

function calculateProjectProgress(project: any) {
  const masterPekerjaan = project.masterPekerjaan ?? [];
  const laporanHarian = project.laporanHarian ?? [];
  const teknisiList = project.teknisiList ?? [];

  const getDivisionProgress = (division: string) => {
    /**
     * 1. Ambil seluruh master pekerjaan berdasarkan divisi
     */
    const divisionTasks = masterPekerjaan.filter((task: any) => {
      const kategori = normalize(task.kategori);
      const divisi = normalize(task.divisi);

      return (
        kategori.includes(division) ||
        divisi.includes(division)
      );
    });

    const totalMasterCount = divisionTasks.length;

    if (totalMasterCount === 0) {
      return 0;
    }

    /**
     * 2. Ambil laporan harian teknisi dari divisi tersebut
     */
    const divisionReports = laporanHarian.filter((laporan: any) => {
      const assignment = teknisiList.find(
        (teknisi: any) =>
          teknisi.teknisiId === laporan.teknisiId,
      );

      const teknisiDivision = normalize(assignment?.divisi);

      return teknisiDivision.includes(division);
    });

    /**
     * 3. Hitung pekerjaan unik yang sudah selesai
     *
     * Set digunakan supaya satu pekerjaan yang dilaporkan
     * beberapa kali tetap dihitung 1 pekerjaan.
     */
    const completedTaskIds = new Set<string>();

    divisionReports.forEach((laporan: any) => {
      const details = laporan.detailPekerjaan ?? [];

      details.forEach((detail: any) => {
        if (
          detail.isCompleted &&
          detail.masterPekerjaanId
        ) {
          completedTaskIds.add(
            String(detail.masterPekerjaanId),
          );
        }
      });
    });

    /**
     * 4. Persentase progress divisi
     */
    const percent = Math.round(
      (completedTaskIds.size / totalMasterCount) * 100,
    );

    return Math.min(percent, 100);
  };

  const progElectrical = getDivisionProgress("ELECTRICAL");
  const progVentilasi = getDivisionProgress("VENTILASI");
  const progCages = getDivisionProgress("CAGES");

  /**
   * Hanya divisi yang mempunyai master pekerjaan
   * yang ikut dalam perhitungan akumulasi.
   */
  const activeDivisions = DIVISIONS.filter((division) => {
    return masterPekerjaan.some((task: any) => {
      const kategori = normalize(task.kategori);
      const divisi = normalize(task.divisi);

      return (
        kategori.includes(division) ||
        divisi.includes(division)
      );
    });
  });

  const progressMap: Record<string, number> = {
    ELECTRICAL: progElectrical,
    VENTILASI: progVentilasi,
    CAGES: progCages,
  };

  const totalAkumulasi =
    activeDivisions.length > 0
      ? Math.round(
          activeDivisions.reduce(
            (total, division) =>
              total + progressMap[division],
            0,
          ) / activeDivisions.length,
        )
      : 0;

  return {
    electrical: progElectrical,
    ventilasi: progVentilasi,
    cages: progCages,
    total: Math.min(totalAkumulasi, 100),
  };
}

export default async function AdminProjectPage() {
  /**
   * ============================================================
   * AMBIL DATA PROJECT
   * ============================================================
   *
   * Progress sekarang dihitung dari:
   *
   * project
   * ├── teknisiList
   * │   └── teknisi + divisi
   * │
   * ├── masterPekerjaan
   * │
   * └── laporanHarian
   *      └── detailPekerjaan
   *           └── masterPekerjaanId + isCompleted
   *
   * Ini mengikuti logika halaman detail project yang kamu kirim.
   */
  const projects = await db.project.findMany({
    include: {
      teknisiList: {
        include: {
          teknisi: true,
        },
      },

      masterPekerjaan: true,

      laporanHarian: {
        include: {
          teknisi: true,
          detailPekerjaan: {
            include: {
              masterPekerjaan: true,
            },
          },
        },
        orderBy: {
          tanggalLaporan: "asc",
        },
      },
    },

    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12 font-sans">

      {/* ========================================================
          HEADER
      ======================================================== */}
      <div className="relative flex flex-col gap-6 overflow-hidden rounded-[30px] border border-rose-950/25 bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl sm:flex-row sm:items-center sm:justify-between">

        <div className="relative z-10 space-y-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3.5 py-1 text-xs font-semibold text-rose-200 shadow-sm backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Sistem Manajemen Data
          </span>

          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Manajemen Project
          </h1>

          <p className="max-w-xl text-xs font-medium leading-relaxed text-rose-100/80 sm:text-sm">
            Kelola seluruh project konstruksi, pemantauan
            progress divisi, dan penugasan teknisi lapangan
            dengan mudah.
          </p>
        </div>

        <Link
          href="/admin/project/tambah"
          className="relative z-10 inline-flex shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-white px-6 py-3 text-xs font-extrabold text-[#800020] shadow-lg transition-all hover:scale-[1.02] hover:bg-rose-50 active:scale-[0.98] sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          Tambah Project Baru
        </Link>

        <div className="pointer-events-none absolute -bottom-12 -right-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl" />

        <div className="pointer-events-none absolute -left-20 -top-20 h-48 w-48 rounded-full bg-white/5 blur-3xl" />
      </div>

      {/* ========================================================
          DAFTAR PROJECT
      ======================================================== */}
      <div className="grid grid-cols-1 gap-5">

        {projects.length === 0 ? (

          <div className="space-y-3 rounded-[30px] border border-dashed border-gray-300 bg-white p-16 text-center shadow-sm">

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-[#800020]">
              <Building2 className="h-8 w-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-sm font-bold text-gray-900">
                Belum ada project
              </h3>

              <p className="text-xs font-medium text-gray-500">
                Mulai buat project konstruksi baru dengan
                menekan tombol di atas.
              </p>
            </div>
          </div>

        ) : (

          projects.map((proj: any) => {

            /* ==================================================
               DATA TEKNISI
            ================================================== */

            const teknisiList =
              proj.teknisiList ?? [];

            const countElectrical =
              teknisiList.filter(
                (t: any) =>
                  normalize(t.divisi) ===
                  "ELECTRICAL",
              ).length;

            const countVentilasi =
              teknisiList.filter(
                (t: any) =>
                  normalize(t.divisi) ===
                  "VENTILASI",
              ).length;

            const countCages =
              teknisiList.filter(
                (t: any) =>
                  normalize(t.divisi) ===
                  "CAGES",
              ).length;

            const totalTeknisiLokasi =
              teknisiList.length;

            /* ==================================================
               AKUMULASI PROGRESS
            ================================================== */

            const progress =
              calculateProjectProgress(proj);

            const progElectrical =
              progress.electrical;

            const progVentilasi =
              progress.ventilasi;

            const progCages =
              progress.cages;

            const totalAkumulasi =
              progress.total;

            /* ==================================================
               DEADLINE
            ================================================== */

            const targetDate =
              proj.targetSelesai ||
              proj.target ||
              proj.createdAt;

            const isActive =
              normalize(proj.status) ===
              "AKTIF";

            return (
              <div
                key={proj.id}
                className="group flex flex-col justify-between gap-6 rounded-[30px] border border-gray-200/80 bg-white p-6 shadow-sm transition-all hover:-translate-y-[1px] hover:shadow-lg md:p-7 lg:flex-row lg:items-center"
              >

                {/* ==================================================
                    KOLOM 1 — INFORMASI PROJECT
                ================================================== */}
                <div className="min-w-[260px] space-y-2.5 lg:max-w-xs">

                  <div className="flex items-center gap-2.5">

                    <h2 className="text-sm font-extrabold tracking-tight text-gray-900 transition-colors group-hover:text-[#800020] sm:text-base">
                      {proj.nama}
                    </h2>

                    <span
                      className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[10px] font-bold ${
                        isActive
                          ? "border-emerald-200/60 bg-emerald-50 text-emerald-700"
                          : "border-gray-200 bg-gray-100 text-gray-700"
                      }`}
                    >
                      {proj.status || "Aktif"}
                    </span>
                  </div>

                  <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#800020]" />
                    <span className="truncate">
                      {proj.lokasi || "-"}
                    </span>
                  </p>

                  <p className="text-xs font-medium text-gray-400">
                    Quotation:{" "}
                    <span className="font-bold text-gray-700">
                      {proj.quotationNumber || "-"}
                    </span>
                  </p>
                </div>

                {/* ==================================================
                    KOLOM 2 — AKUMULASI PROGRESS
                ================================================== */}
                <div className="flex-1 rounded-[24px] border border-gray-100 bg-gray-50/70 p-4">

                  <div className="space-y-3">

                    {/* Header progress */}
                    <div className="flex items-center justify-between">

                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                        Akumulasi Progress
                      </span>

                      <span className="text-xs font-black text-[#800020]">
                        {totalAkumulasi}%
                      </span>
                    </div>

                    {/* Progress utama */}
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200/80">

                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#800020] via-[#950025] to-[#b00030] transition-all duration-700"
                        style={{
                          width: `${totalAkumulasi}%`,
                        }}
                      />
                    </div>

                    {/* ==================================================
                        PROGRESS PER DIVISI
                    ================================================== */}
                    <div className="grid grid-cols-3 gap-2 border-t border-gray-200/60 pt-3">

                      {/* Electrical */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium text-gray-400">
                            Electrical
                          </span>

                          <span className="text-[10px] font-black text-gray-800">
                            {progElectrical}%
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-[#800020] transition-all duration-500"
                            style={{
                              width: `${progElectrical}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Ventilasi */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium text-gray-400">
                            Ventilasi
                          </span>

                          <span className="text-[10px] font-black text-gray-800">
                            {progVentilasi}%
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-[#E11D48] transition-all duration-500"
                            style={{
                              width: `${progVentilasi}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Cages */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-medium text-gray-400">
                            Cages
                          </span>

                          <span className="text-[10px] font-black text-gray-800">
                            {progCages}%
                          </span>
                        </div>

                        <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                          <div
                            className="h-full rounded-full bg-[#F59E0B] transition-all duration-500"
                            style={{
                              width: `${progCages}%`,
                            }}
                          />
                        </div>
                      </div>

                    </div>
                  </div>
                </div>

                {/* ==================================================
                    KOLOM 3 — DEADLINE & TEKNISI
                ================================================== */}
                <div className="flex min-w-[210px] flex-col justify-center gap-3 text-xs text-gray-600">

                  {/* Deadline */}
                  <div className="flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-sm">

                    <div className="rounded-xl border border-rose-100/60 bg-rose-50 p-2 text-[#800020]">
                      <Calendar className="h-3.5 w-3.5" />
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold uppercase leading-tight tracking-wide text-gray-400">
                        Deadline
                      </span>

                      <span className="font-bold text-gray-800">
                        {targetDate
                          ? new Date(
                              targetDate,
                            ).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "-"}
                      </span>
                    </div>
                  </div>

                  {/* Teknisi */}
                  <div className="flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-sm">

                    <div className="rounded-xl border border-rose-100/60 bg-rose-50 p-2 text-[#800020]">
                      <Users className="h-3.5 w-3.5" />
                    </div>

                    <div>
                      <span className="block text-[10px] font-bold uppercase leading-tight tracking-wide text-gray-400">
                        Teknisi ({totalTeknisiLokasi}{" "}
                        Orang)
                      </span>

                      <span
                        className="block max-w-[160px] truncate font-bold text-gray-800"
                        title={`${countElectrical} Electrical, ${countVentilasi} Ventilasi, ${countCages} Cages`}
                      >
                        {countElectrical} Elec |{" "}
                        {countVentilasi} Vent |{" "}
                        {countCages} Cage
                      </span>
                    </div>
                  </div>
                </div>

                {/* ==================================================
                    KOLOM 4 — AKSI
                ================================================== */}
                <div className="flex shrink-0 items-center justify-end gap-2 lg:justify-center">

                  <Link
                    href={`/admin/project/${proj.id}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] px-4 py-3 text-xs font-bold text-white shadow-md transition-all hover:scale-[1.02] hover:opacity-95 active:scale-[0.98]"
                  >
                    Detail
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>

                  <DeleteProjectButton
                    projectId={proj.id}
                    projectName={proj.nama}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}