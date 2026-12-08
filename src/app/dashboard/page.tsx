// DASHBOARD TEKNISI
// LIGHT MODE - MAROON & CLEAN PROFESSIONAL
// Target pekerjaan mengikuti input Admin per kategori/subkategori

import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  ArrowRight,
  Calendar,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  ChevronRight,
  TrendingUp,
  FileText,
  Clock3,
  Wrench,
  ClipboardCheck,
} from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getSession();

  const teknisiId = session?.id;
  const divisiTeknisi = session?.divisi;

  let laporanList: any[] = [];
  let masterPekerjaanList: any[] = [];
  let projectAktif: any = null;
  let kendalaAktif: any = null;

  try {
    // ============================================================
    // PROJECT AKTIF TEKNISI
    // ============================================================

    const penugasan = await (db.projectTechnician as any).findFirst({
      where: {
        teknisiId: teknisiId,
      },
      include: {
        project: true,
      },
    });

    projectAktif = penugasan?.project || null;

    // ============================================================
    // MASTER PEKERJAAN BERDASARKAN DIVISI
    // Mengambil targetHari dan tanggalMulai dari input Admin
    // ============================================================

    if (projectAktif) {
      masterPekerjaanList = await db.masterPekerjaanProject.findMany({
        where: {
          projectId: projectAktif.id,
          kategori: (divisiTeknisi as any) || undefined,
        },
        orderBy: [
          { kategori: "asc" },
          { subKategori: "asc" },
          { namaTugas: "asc" },
        ],
      });
    }

    // ============================================================
    // LAPORAN HARIAN
    // ============================================================

    if (teknisiId) {
      laporanList = await (db.laporanHarian as any).findMany({
        where: {
          teknisiId: teknisiId,
          ...(projectAktif
            ? {
                projectId: projectAktif.id,
              }
            : {}),
        },
        include: {
          detailPekerjaan: true,
        },
        orderBy: {
          tanggalLaporan: "asc",
        },
      });

      // ============================================================
      // KENDALA AKTIF TEKNISI
      // ============================================================

      kendalaAktif = await db.laporanKendala.findFirst({
        where: {
          teknisiId: teknisiId,
          status: {
            in: ["OPEN", "IN_PROGRESS"],
          },
          ...(projectAktif
            ? {
                projectId: projectAktif.id,
              }
            : {}),
        },
        orderBy: {
          tanggalLaporan: "desc",
        },
      });

      // Fallback berdasarkan project jika tidak ditemukan
      if (!kendalaAktif && projectAktif) {
        kendalaAktif = await db.laporanKendala.findFirst({
          where: {
            projectId: projectAktif.id,
            status: {
              in: ["OPEN", "IN_PROGRESS"],
            },
          },
          orderBy: {
            tanggalLaporan: "desc",
          },
        });
      }
    }
  } catch (err) {
    console.error("Gagal mengambil data database:", err);
  }

  // ============================================================
  // HARI KERJA BERDASARKAN LAPORAN
  // Hanya untuk informasi dashboard, bukan target pekerjaan
  // ============================================================

  const totalHariKerja = laporanList.length;
  const dayKe = totalHariKerja > 0 ? totalHariKerja : 1;

  // ============================================================
  // LAPORAN HARI INI
  // ============================================================

  const sekarang = new Date();

  const todayStr = [
    sekarang.getFullYear(),
    String(sekarang.getMonth() + 1).padStart(2, "0"),
    String(sekarang.getDate()).padStart(2, "0"),
  ].join("-");

  const laporanHariIni = laporanList.find((laporan: any) => {
    try {
      const tanggal = new Date(laporan.tanggalLaporan);

      const tanggalStr = [
        tanggal.getFullYear(),
        String(tanggal.getMonth() + 1).padStart(2, "0"),
        String(tanggal.getDate()).padStart(2, "0"),
      ].join("-");

      return tanggalStr === todayStr;
    } catch {
      return false;
    }
  });

  // ============================================================
  // LAPORAN TERAKHIR
  // ============================================================

  const laporanTerakhir =
    laporanList.length > 0 ? laporanList[laporanList.length - 1] : null;

  const activeLaporan = laporanHariIni || laporanTerakhir;

  // ============================================================
  // HITUNG PROGRESS PEKERJAAN
  // ============================================================

  const masterIdsDivisi = new Set(
    masterPekerjaanList.map((item: any) => item.id),
  );

  const selesaiIds = new Set<string>();

  laporanList.forEach((laporan: any) => {
    if (laporan.detailPekerjaan && Array.isArray(laporan.detailPekerjaan)) {
      laporan.detailPekerjaan.forEach((detail: any) => {
        if (
          detail.isCompleted &&
          masterIdsDivisi.has(detail.masterPekerjaanId)
        ) {
          selesaiIds.add(detail.masterPekerjaanId);
        }
      });
    }
  });

  const totalTugasDivisi = masterPekerjaanList.length;

  const overallProgress =
    totalTugasDivisi > 0
      ? Math.min(100, Math.round((selesaiIds.size / totalTugasDivisi) * 100))
      : 0;

  // ============================================================
  // PROGRESS SUB KATEGORI
  // ============================================================

  const subKategoriMap = new Map<
    string,
    {
      total: number;
      selesai: number;
      nama: string;
    }
  >();

  masterPekerjaanList.forEach((item: any) => {
    const subKey = item.subKategori || item.kategori || "Umum";

    if (!subKategoriMap.has(subKey)) {
      subKategoriMap.set(subKey, {
        total: 0,
        selesai: 0,
        nama: subKey,
      });
    }

    const dataSub = subKategoriMap.get(subKey)!;

    dataSub.total += 1;

    if (selesaiIds.has(item.id)) {
      dataSub.selesai += 1;
    }
  });

  const progressPerSubKategori = Array.from(subKategoriMap.values()).map(
    (sub) => {
      const persentase =
        sub.total > 0 ? Math.round((sub.selesai / sub.total) * 100) : 0;

      return {
        ...sub,
        persentase,
      };
    },
  );

  // ============================================================
  // DETAIL LAPORAN AKTIF
  // ============================================================

  const detailPekerjaanAktif = activeLaporan?.detailPekerjaan || [];

  const mapMasterPekerjaan = new Map(
    masterPekerjaanList.map((m: any) => [m.id, m]),
  );

  const listPekerjaanAktif = detailPekerjaanAktif.map((detail: any) => ({
    ...detail,
    master: mapMasterPekerjaan.get(detail.masterPekerjaanId),
  }));

  // ============================================================
  // DONUT CHART
  // ============================================================

  let cumulativePercent = 0;

  const chartColors = ["#800020", "#A91D3A", "#C73659", "#500014", "#90001F"];

  const conicGradientStops =
    progressPerSubKategori.length > 0
      ? progressPerSubKategori
          .map((sub, idx) => {
            const start = cumulativePercent;

            cumulativePercent +=
              sub.persentase > 0
                ? sub.persentase
                : (1 / progressPerSubKategori.length) * 100;

            const color = chartColors[idx % chartColors.length];

            return `${color} ${start}% ${cumulativePercent}%`;
          })
          .join(", ")
      : "#e2e8f0 0% 100%";

  // ============================================================
  // TARGET PEKERJAAN DARI INPUT ADMIN
  // Sumber: MasterPekerjaanProject
  // ============================================================

  const targetMap = new Map<
    string,
    {
      nama: string;
      kategori: string;
      targetHari: number;
      tanggalMulai: Date | null;
    }
  >();

  masterPekerjaanList.forEach((item: any) => {
    const kategori = item.kategori || "UMUM";
    const subKategori = item.subKategori || "";
    const key = `${kategori}-${subKategori || kategori}`;

    // Setiap kategori/subkategori hanya ditampilkan sekali
    if (!targetMap.has(key)) {
      targetMap.set(key, {
        nama: subKategori || kategori,
        kategori,
        targetHari: Number(item.targetHari) || 0,
        tanggalMulai: item.tanggalMulai ? new Date(item.tanggalMulai) : null,
      });
    }
  });

  // Menghitung waktu berjalan berdasarkan tanggal kalender
  const hariIniUTC = Date.UTC(
    sekarang.getFullYear(),
    sekarang.getMonth(),
    sekarang.getDate(),
  );

  const targetPekerjaanList = Array.from(targetMap.values()).map((item) => {
    let hariBerjalan = 0;

    if (item.tanggalMulai) {
      const tanggalMulaiUTC = Date.UTC(
        item.tanggalMulai.getFullYear(),
        item.tanggalMulai.getMonth(),
        item.tanggalMulai.getDate(),
      );

      const selisihHari = Math.floor(
        (hariIniUTC - tanggalMulaiUTC) / (1000 * 60 * 60 * 24),
      );

      hariBerjalan = Math.max(0, selisihHari + 1);
    }

    const targetHari = item.targetHari;

    const targetProgress =
      targetHari > 0
        ? Math.min(100, Math.round((hariBerjalan / targetHari) * 100))
        : 0;

    const sisaHari = targetHari - hariBerjalan;

    return {
      ...item,
      hariBerjalan,
      targetProgress,
      sisaHari,
      terlambat: targetHari > 0 && sisaHari < 0,
      tanggalMulaiLabel: item.tanggalMulai
        ? item.tanggalMulai.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "Belum ditentukan",
    };
  });

  // ============================================================
  // TANGGAL SEKARANG
  // ============================================================

  const tanggalSekarang = sekarang.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <>
      {/* ==========================================================
          ANIMATION
      ========================================================== */}

      <style>
        {`
          @keyframes ansellMascotFloat {
            0%, 100% {
              transform: translateY(0px) rotate(0deg);
            }
            50% {
              transform: translateY(-9px) rotate(-1deg);
            }
          }

          @keyframes ansellGlowPulse {
            0%, 100% {
              opacity: 0.35;
              transform: scale(1);
            }
            50% {
              opacity: 0.6;
              transform: scale(1.08);
            }
          }

          .ansell-mascot {
            animation: ansellMascotFloat 5s ease-in-out infinite;
          }

          .ansell-mascot-glow {
            animation: ansellGlowPulse 4s ease-in-out infinite;
          }
        `}
      </style>

      <div className="relative min-h-screen overflow-hidden bg-slate-50/60 pb-16 font-sans text-slate-900">
        {/* Background glow */}
        <div className="pointer-events-none absolute left-1/4 top-0 h-[25rem] w-[25rem] rounded-full bg-rose-900/5 blur-[120px]" />

        <div className="pointer-events-none absolute right-0 top-[25%] h-[20rem] w-[20rem] rounded-full bg-rose-900/[0.025] blur-[100px]" />

        <div className="relative z-10 mx-auto max-w-7xl space-y-6 px-4 pt-6 sm:px-6 lg:px-8">
          {/* ========================================================
              HERO BANNER
          ======================================================== */}

          <div className="group relative isolate min-h-[320px] overflow-hidden rounded-[30px] border border-[#800020]/30 bg-gradient-to-br from-[#43000F] via-[#800020] to-[#43000F] px-6 py-7 text-white shadow-[0_22px_60px_rgba(128,0,32,0.20)] sm:px-8 sm:py-8 lg:min-h-[315px]">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-rose-300/10 blur-3xl" />

            <div className="pointer-events-none absolute -bottom-32 right-[20%] h-72 w-72 rounded-full bg-red-300/10 blur-3xl" />

            <div
              className="pointer-events-none absolute inset-0 opacity-[0.055]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.8) 1px, transparent 1px)",
                backgroundSize: "34px 34px",
                maskImage:
                  "linear-gradient(to right, transparent 5%, black 50%, transparent 100%)",
              }}
            />

            <div className="pointer-events-none absolute right-[19%] top-1/2 hidden h-[270px] w-[270px] -translate-y-1/2 rounded-full border border-white/[0.08] lg:block" />

            <div className="pointer-events-none absolute right-[21%] top-1/2 hidden h-[205px] w-[205px] -translate-y-1/2 rounded-full border border-white/[0.06] lg:block" />

            <div className="pointer-events-none absolute right-[24%] top-1/2 hidden h-[145px] w-[145px] -translate-y-1/2 rounded-full border border-white/[0.05] lg:block" />

            {/* LEFT CONTENT */}

            <div className="relative z-30 max-w-full space-y-4 sm:max-w-[63%] lg:max-w-[61%]">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-rose-100 shadow-sm backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Dashboard Teknisi
              </div>

              <div>
                <p className="mb-1 text-xs font-semibold text-rose-200">
                  Selamat Datang,
                </p>

                <h1 className="text-2xl font-black tracking-tight sm:text-3xl lg:text-[36px]">
                  {session?.nama || "Teknisi"}
                </h1>

                <div className="mt-1 flex items-center gap-2">
                  <span className="rounded-lg border border-white/10 bg-white/10 px-2 py-1 text-[9px] font-black uppercase tracking-[0.12em] text-rose-100">
                    Teknisi
                  </span>

                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-rose-200/80">
                    {divisiTeknisi || "Umum"}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="mt-1 h-8 w-1 rounded-full bg-rose-300/70" />

                <p className="max-w-md text-xs italic leading-5 text-white/75 sm:text-sm">
                  "for your BETTER & SMARTER farming."
                </p>
              </div>

              {/* PROJECT + DATE */}

              <div className="flex max-w-[640px] flex-wrap gap-3 pt-1">
                <div className="flex min-w-[220px] items-center gap-3 rounded-2xl border border-white/10 bg-black/15 px-3 py-2.5 shadow-sm backdrop-blur-md transition-all duration-300 hover:bg-black/20">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                    <MapPin className="h-4 w-4 text-rose-200" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[9px] font-bold uppercase tracking-wider text-white/45">
                      Project Aktif
                    </p>

                    <p className="truncate text-xs font-black text-white">
                      {projectAktif?.nama || "Belum ada penugasan"}
                    </p>

                    <p className="truncate text-[10px] text-rose-200/70">
                      {projectAktif?.lokasi || "-"}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-[205px] items-center gap-3 rounded-2xl border border-white/10 bg-black/15 px-3 py-2.5 shadow-sm backdrop-blur-md transition-all duration-300 hover:bg-black/20">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/10">
                    <Calendar className="h-4 w-4 text-rose-200" />
                  </div>

                  <div>
                    <p className="text-[9px] font-bold uppercase tracking-wider text-white/45">
                      Hari Ini
                    </p>

                    <p className="text-xs font-black text-white">
                      {tanggalSekarang}
                    </p>

                    <p className="text-[10px] text-rose-200/70">
                      Day ke-{dayKe} Kerja
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* MASCOT AYAM TEKNISI */}

            <div className="pointer-events-none absolute bottom-[-48px] right-[-20px] z-10 hidden w-[330px] lg:block xl:w-[395px]">
              <div className="ansell-mascot-glow absolute left-1/2 top-[45%] h-[230px] w-[230px] -translate-x-1/2 rounded-full bg-red-300/20 blur-3xl" />

              <img
                src="/ayam-teknisi.png"
                alt="Maskot Teknisi ANSELLAPOR"
                className="ansell-mascot relative w-full origin-bottom object-contain drop-shadow-[0_25px_30px_rgba(0,0,0,0.35)] transition-transform duration-700 group-hover:scale-[1.035]"
              />
            </div>

            {/* STATUS FLOATING CARD */}

            <div className="absolute bottom-6 right-6 z-30 hidden rounded-2xl border border-white/10 bg-black/20 px-4 py-3 shadow-xl backdrop-blur-md xl:block">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                </div>

                <div>
                  <p className="text-[9px] font-bold uppercase tracking-wider text-white/45">
                    Status
                  </p>

                  <p className="text-xs font-black text-white">Siap Bertugas</p>
                </div>
              </div>
            </div>

            <div className="absolute right-[34%] top-10 hidden h-2 w-2 rounded-full bg-rose-300/50 lg:block" />
            <div className="absolute right-[28%] bottom-12 hidden h-1.5 w-1.5 rounded-full bg-white/30 lg:block" />
            <div className="absolute right-[38%] bottom-20 hidden h-1 w-1 rounded-full bg-white/30 lg:block" />
          </div>

          {/* ========================================================
              QUICK ACTION + PROGRESS SUMMARY
          ======================================================== */}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* QUICK INPUT */}

            <Link
              href="/dashboard/input"
              className="group relative flex overflow-hidden rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#800020]/30 hover:shadow-[0_18px_40px_rgba(128,0,32,0.10)]"
            >
              <div className="absolute right-[-40px] top-[-40px] h-32 w-32 rounded-full bg-rose-100/70 blur-2xl transition-all group-hover:bg-rose-200/80" />

              <div className="relative z-10 flex w-full items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-[#800020] shadow-sm transition-transform duration-300 group-hover:scale-105">
                    <FileText className="h-6 w-6" />
                  </div>

                  <div>
                    <span className="inline-flex rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-[#800020]">
                      Aksi Cepat
                    </span>

                    <h3 className="mt-1.5 text-sm font-black text-slate-900">
                      Input Laporan
                    </h3>

                    <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                      Catat pekerjaan hari ini
                    </p>
                  </div>
                </div>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 transition-all group-hover:border-[#800020] group-hover:bg-[#800020]">
                  <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-white" />
                </div>
              </div>
            </Link>

            {/* PROGRESS SUMMARY */}

            <div className="rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)] lg:col-span-2">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Progress Pekerjaan
                  </p>

                  <h2 className="mt-1 text-lg font-black text-slate-900">
                    {overallProgress}%
                  </h2>
                </div>

                <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />

                  <span className="text-[9px] font-black uppercase tracking-wider text-emerald-700">
                    Progress Aktif
                  </span>
                </div>
              </div>

              <div className="mt-4 h-3 overflow-hidden rounded-full border border-slate-100 bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#800020] via-[#A91D3A] to-[#C73659] shadow-[0_0_12px_rgba(128,0,32,0.20)] transition-all duration-700"
                  style={{
                    width: `${overallProgress}%`,
                  }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[10px] font-medium text-slate-400">
                <span>{selesaiIds.size} pekerjaan selesai</span>

                <span>dari {masterPekerjaanList.length} pekerjaan</span>
              </div>
            </div>
          </div>

          {/* ========================================================
              GRID PROGRESS + TARGET + KENDALA
          ======================================================== */}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* PROGRESS PER SUB KATEGORI */}

            <div className="flex flex-col justify-between space-y-6 rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)] sm:p-8 lg:col-span-2">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#800020]">
                      <TrendingUp className="h-4 w-4" />
                      Progres per Sub-Kategori
                    </h2>

                    <p className="mt-1 text-[10px] font-medium text-slate-400">
                      {progressPerSubKategori.map((s) => s.nama).join(" · ") ||
                        `Divisi ${divisiTeknisi || "Umum"}`}
                    </p>
                  </div>

                  <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[9px] font-black text-[#800020]">
                    Hari Ini
                  </span>
                </div>

                <div className="grid grid-cols-1 items-center gap-8 pt-7 md:grid-cols-12">
                  {/* DONUT */}

                  <div className="flex flex-col items-center justify-center md:col-span-4">
                    <div
                      className="relative flex h-40 w-40 items-center justify-center rounded-full shadow-inner"
                      style={{
                        background: `conic-gradient(${conicGradientStops})`,
                      }}
                    >
                      <div className="absolute flex h-[104px] w-[104px] flex-col items-center justify-center rounded-full bg-white shadow-sm">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Total
                        </span>

                        <span className="text-2xl font-black text-[#800020]">
                          {overallProgress}%
                        </span>

                        <span className="text-[9px] text-slate-400">
                          semua kategori
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* PROGRESS LIST */}

                  <div className="space-y-5 md:col-span-8">
                    <p className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                      Progress pekerjaan
                    </p>

                    {progressPerSubKategori.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-7 text-center">
                        <ClipboardCheck className="mx-auto h-7 w-7 text-slate-300" />

                        <p className="mt-2 text-xs font-medium italic text-slate-400">
                          Belum ada data pekerjaan untuk divisi{" "}
                          {divisiTeknisi || "-"}.
                        </p>
                      </div>
                    ) : (
                      progressPerSubKategori.map((sub) => (
                        <div key={sub.nama} className="space-y-2">
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span className="flex min-w-0 items-center gap-2 font-bold text-slate-800">
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#800020]" />

                              <span className="truncate">{sub.nama}</span>
                            </span>

                            <div className="shrink-0 space-x-2">
                              <span className="font-black text-[#800020]">
                                {sub.persentase}%
                              </span>

                              <span className="text-[10px] font-medium text-slate-400">
                                {sub.selesai}/{sub.total}
                              </span>
                            </div>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full border border-slate-100 bg-slate-100">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#800020] to-rose-700 transition-all duration-700"
                              style={{
                                width: `${sub.persentase}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* SMALL SUMMARY */}

              {progressPerSubKategori.length > 0 && (
                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
                  {progressPerSubKategori.map((sub) => (
                    <div
                      key={sub.nama}
                      className="rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-center"
                    >
                      <p className="truncate text-[9px] font-bold text-slate-500">
                        {sub.nama}
                      </p>

                      <p className="mt-0.5 text-xs font-black text-[#800020]">
                        {sub.persentase}%
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT SIDE */}

            <div className="space-y-6">
              {/* ==================================================
                  TARGET PEKERJAAN - DATA INPUT ADMIN
              ================================================== */}

              <div className="space-y-4 rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-xs font-black uppercase tracking-wider text-[#800020]">
                      Target Pekerjaan
                    </h2>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Target yang ditentukan Administrator
                    </p>
                  </div>

                  <span className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[9px] font-black text-[#800020]">
                    {targetPekerjaanList.length} Kategori
                  </span>
                </div>

                {targetPekerjaanList.length > 0 ? (
                  <div className="space-y-4">
                    {targetPekerjaanList.map((item, index) => (
                      <div
                        key={`${item.kategori}-${item.nama}`}
                        className="space-y-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                              Target {index + 1}
                            </p>

                            <h3 className="mt-1 text-sm font-black text-slate-900">
                              {item.nama}
                            </h3>
                          </div>

                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold ${
                              !item.tanggalMulai
                                ? "bg-slate-100 text-slate-500"
                                : item.hariBerjalan === 0
                                  ? "bg-blue-50 text-blue-700"
                                  : item.terlambat
                                    ? "bg-red-50 text-red-700"
                                    : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {!item.tanggalMulai
                              ? "Belum Ada Jadwal"
                              : item.hariBerjalan === 0
                                ? "Belum Dimulai"
                                : item.terlambat
                                  ? "Melewati Target"
                                  : "Berjalan"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-[9px] font-medium text-slate-400">
                              Target Admin
                            </p>

                            <p className="mt-1 text-base font-black text-slate-900">
                              {item.targetHari > 0
                                ? `${item.targetHari} Hari`
                                : "-"}
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] font-medium text-slate-400">
                              Tanggal Mulai
                            </p>

                            <p className="mt-1 text-xs font-bold text-slate-700">
                              {item.tanggalMulaiLabel}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#800020] to-rose-600 transition-all duration-700"
                              style={{
                                width: `${item.targetProgress}%`,
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[9px] font-semibold">
                            <span className="text-slate-500">
                              {item.tanggalMulai
                                ? `Hari ke-${item.hariBerjalan}`
                                : "Menunggu tanggal mulai"}
                            </span>

                            <span className="text-[#800020]">
                              {item.targetProgress}% waktu berjalan
                            </span>
                          </div>
                        </div>

                        {item.targetHari > 0 && item.tanggalMulai && (
                          <div
                            className={`rounded-xl px-3 py-2 text-[10px] font-semibold ${
                              item.terlambat
                                ? "bg-red-50 text-red-700"
                                : item.sisaHari === 0
                                  ? "bg-amber-50 text-amber-700"
                                  : "bg-rose-50 text-[#800020]"
                            }`}
                          >
                            {item.terlambat
                              ? `Melewati target ${Math.abs(item.sisaHari)} hari`
                              : item.sisaHari === 0
                                ? "Hari ini merupakan batas target"
                                : `Sisa ${item.sisaHari} hari dari target`}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <Calendar className="mx-auto h-8 w-8 text-slate-300" />

                    <p className="mt-3 text-xs font-bold text-slate-600">
                      Target pekerjaan belum tersedia
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      Target akan muncul setelah Admin menginput kategori
                      pekerjaan pada project.
                    </p>
                  </div>
                )}
              </div>

              {/* ==================================================
                  KENDALA AKTIF
              ================================================== */}

              <div className="space-y-3 rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)]">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#800020]">
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                    Kendala Aktif
                  </h2>

                  <Link
                    href="/dashboard/kendala"
                    className="group flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-[#800020] transition-all hover:bg-rose-100"
                  >
                    Detail
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>

                <div className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs font-medium leading-relaxed text-amber-900">
                  {kendalaAktif ? (
                    <>
                      <div className="flex items-center gap-1 font-bold">
                        <MapPin className="h-3 w-3 text-red-600" />

                        <span>
                          {kendalaAktif.lokasi || "Lokasi tidak dicantumkan"}
                        </span>
                      </div>

                      <p className="mt-1.5 text-amber-800/90">
                        {kendalaAktif.catatanKendala ||
                          "Tidak ada catatan kendala"}
                      </p>
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />

                      <span>Tidak ada kendala aktif yang dilaporkan.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================
              PEKERJAAN HARI INI
          ======================================================== */}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)] sm:p-8 lg:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#800020]">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Pekerjaan Hari Ini / Laporan Terakhir
                </h2>

                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700">
                  {listPekerjaanAktif.length} pekerjaan
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[9px] font-black uppercase tracking-wider text-slate-500">
                      <th className="px-3 py-3">No</th>
                      <th className="px-3 py-3">Tanggal</th>
                      <th className="px-3 py-3">Jenis Pekerjaan</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Tenaga Bantu</th>
                      <th className="px-3 py-3 text-right">Progress</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {listPekerjaanAktif.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center">
                          <div className="flex flex-col items-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-300">
                              <Wrench className="h-6 w-6" />
                            </div>

                            <p className="mt-3 text-xs font-medium italic text-slate-400">
                              Belum ada laporan pekerjaan yang diinput.
                            </p>

                            <Link
                              href="/dashboard/input"
                              className="mt-2 text-[10px] font-black text-[#800020] hover:underline"
                            >
                              Buka Form Input →
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      listPekerjaanAktif.map((item: any, idx: number) => (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td className="px-3 py-3.5 font-bold text-slate-400">
                            {idx + 1}.
                          </td>

                          <td className="whitespace-nowrap px-3 py-3.5 text-slate-500">
                            {activeLaporan?.tanggalLaporan
                              ? new Date(
                                  activeLaporan.tanggalLaporan,
                                ).toLocaleDateString("id-ID")
                              : "-"}
                          </td>

                          <td className="px-3 py-3.5 font-semibold text-slate-900">
                            {item.master?.namaTugas || "Pekerjaan Lapangan"}
                          </td>

                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-bold ${
                                item.isCompleted
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : "border-blue-200 bg-blue-50 text-blue-700"
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />

                              {item.isCompleted ? "Selesai" : "Dalam Proses"}
                            </span>
                          </td>

                          <td className="px-3 py-3.5 font-medium text-slate-600">
                            {activeLaporan?.jumlahTenagaBantu || 0} Orang
                          </td>

                          <td className="px-3 py-3.5 text-right font-black text-slate-900">
                            {item.isCompleted ? "100%" : "50%"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* DOKUMENTASI */}

            <div className="flex flex-col justify-between space-y-4 rounded-[28px] border border-slate-200/80 bg-white p-6 shadow-[0_12px_35px_rgba(15,23,42,0.045)] sm:p-8">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#800020]">
                    <ImageIcon className="h-4 w-4" />
                    Dokumentasi Terbaru
                  </h2>

                  <Link
                    href="/dashboard/history"
                    className="flex items-center gap-1 text-[10px] font-bold text-[#800020] transition-colors hover:text-rose-900"
                  >
                    Lihat Semua
                    <ChevronRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4">
                  <div className="group relative flex h-32 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-xs font-medium text-slate-400 shadow-inner">
                    {activeLaporan?.fotoDokumentasi ? (
                      <img
                        src={activeLaporan.fotoDokumentasi}
                        alt="Dokumentasi pekerjaan"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2">
                        <ImageIcon className="h-6 w-6 text-slate-300" />

                        <span>Belum ada foto</span>
                      </div>
                    )}

                    <span className="absolute bottom-2 left-2 rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-1 text-[8px] font-bold text-white backdrop-blur-md">
                      Foto Terbaru
                    </span>
                  </div>

                  <div className="relative flex h-32 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-xs font-medium text-slate-400 shadow-inner">
                    <ImageIcon className="h-6 w-6 text-slate-300" />

                    <span className="absolute bottom-2 left-2 rounded-lg border border-white/10 bg-slate-900/75 px-2.5 py-1 text-[8px] font-bold text-white backdrop-blur-md">
                      Cadangan
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-2 border-t border-slate-100 pt-4">
                <Clock3 className="h-3.5 w-3.5 text-slate-300" />

                <p className="text-center text-[10px] italic text-slate-400">
                  Foto akan otomatis muncul setelah laporan harian diunggah.
                </p>
              </div>
            </div>
          </div>

          {/* ========================================================
              FOOTER STATUS
          ======================================================== */}

          <div className="flex flex-col gap-3 rounded-[24px] border border-rose-100 bg-gradient-to-r from-rose-50/80 via-white to-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#800020] shadow-sm ring-1 ring-rose-100">
                <CheckCircle2 className="h-5 w-5" />
              </div>

              <div>
                <p className="text-xs font-black text-slate-800">
                  Dashboard Teknisi ANSELLAPOR
                </p>

                <p className="mt-0.5 text-[10px] leading-5 text-slate-500">
                  Pantau progress pekerjaan, laporan harian, dokumentasi, dan
                  kendala project dalam satu dashboard.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Sistem Aktif
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
