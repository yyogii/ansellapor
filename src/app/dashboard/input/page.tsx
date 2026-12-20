import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  FileSpreadsheet,
  Calendar,
  ChevronDown,
  MessageSquare,
} from "lucide-react";
import { redirect } from "next/navigation";
import InputLaporanFormClient from "./InputLaporanFormClient";

export default async function InputLaporanPage({
  searchParams,
}: {
  searchParams: { projectId?: string };
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const sessionData = session as any;
  const teknisiId = sessionData.id || sessionData.userId || sessionData.sub;

  let myProjects: any[] = [];
  let masterPekerjaan: any[] = [];
  let allExistingDetails: any[] = [];
  let latestReportDate: Date | null = null;

  try {
    myProjects = await db.project.findMany({
      where: {
        teknisiList: {
          some: {
            teknisiId: teknisiId,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("Gagal ambil project teknisi:", err);
  }

  const selectedProjectId = searchParams.projectId || myProjects[0]?.id;
  const selectedProject = myProjects.find(
    (p: any) => p.id === selectedProjectId,
  );

  try {
    if (selectedProjectId) {
      masterPekerjaan = await db.masterPekerjaanProject.findMany({
        where: {
          projectId: selectedProjectId,
          ...(session?.divisi ? { kategori: session.divisi as any } : {}),
        },
        orderBy: { subKategori: "asc" },
      });

      const allReports = await db.laporanHarian.findMany({
        where: {
          projectId: selectedProjectId,
        },
        orderBy: { tanggalLaporan: "desc" },
        include: {
          detailPekerjaan: true,
        },
      });

      if (allReports.length > 0) {
        latestReportDate = allReports[0].tanggalLaporan;
        allExistingDetails = allReports.flatMap((rep) => rep.detailPekerjaan);
      }
    }
  } catch (err) {
    console.error("Gagal ambil data:", err);
  }

  const defaultDate = new Date();
  if (latestReportDate) {
    const lastReportDay = new Date(latestReportDate).setHours(0, 0, 0, 0);
    const todayDay = new Date().setHours(0, 0, 0, 0);

    if (lastReportDay === todayDay) {
      defaultDate.setDate(defaultDate.getDate() + 1);
    }
  }
  const formattedDefaultDate = defaultDate.toISOString().split("T")[0];

  const validMasterIds = new Set(masterPekerjaan.map((item) => item.id));

  const taskStatusMap: Record<
    string,
    { isSelesai: boolean; statusText: string }
  > = {};

  allExistingDetails.forEach((det) => {
    if (det.isCompleted && validMasterIds.has(det.masterPekerjaanId)) {
      taskStatusMap[det.masterPekerjaanId] = {
        isSelesai: true,
        statusText: "Selesai",
      };
    }
  });

  const totalTugas = masterPekerjaan.length;
  const tugasSelesaiCount = Object.keys(taskStatusMap).length;
  const progressPersen =
    totalTugas > 0
      ? Math.min(100, Math.round((tugasSelesaiCount / totalTugas) * 100))
      : 0;

  const groupedPekerjaan = masterPekerjaan.reduce((acc: any, item: any) => {
    const key = item.subKategori || item.kategori || "Lainnya";
    if (!acc[key]) {
      acc[key] = { aktif: [], selesai: [] };
    }
    if (taskStatusMap[item.id]?.isSelesai) {
      acc[key].selesai.push(item);
    } else {
      acc[key].aktif.push(item);
    }
    return acc;
  }, {});

  async function handleProjectChange(formData: FormData) {
    "use server";
    const newProjectId = formData.get("projectIdDisplay");
    redirect(`/dashboard/input?projectId=${newProjectId}`);
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16 px-4 sm:px-6">
      {/* HEADER UTAMA - MAROON MOTIF PROFESIONAL & INTERAKTIF */}
      <div className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#800020] via-[#6e001b] to-[#4a0013] p-6 sm:p-8 text-white shadow-[0_20px_50px_rgba(128,0,32,0.25)] border border-rose-500/20 transition-all duration-500 hover:shadow-[0_25px_60px_rgba(128,0,32,0.35)] hover:border-rose-400/40">
        {/* Motif Aksen Background Geometric / Pattern Subtle */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.8) 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />

        {/* Dynamic Glow Orbs (Efek Aksen Cahaya Latar Belakang) */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl pointer-events-none group-hover:bg-rose-500/30 transition-all duration-700" />
        <div className="absolute left-1/3 -bottom-16 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-xl pointer-events-none" />

        {/* Pola Linier Diagonal Transparan */}
        <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgba(255,255,255,0.05)_45%,rgba(255,255,255,0.1)_50%,transparent_55%)] pointer-events-none group-hover:translate-x-full transition-transform duration-1000 ease-out" />

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          {/* SISI KIRI: Icon & Judul Halaman */}
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative">
              <div className="p-3.5 sm:p-4 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] transition-transform duration-300 group-hover:scale-105 group-hover:bg-white/15">
                <FileSpreadsheet className="w-7 h-7 sm:w-8 sm:h-8 text-rose-100" />
              </div>
              <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-400 border-2 border-[#800020] rounded-full shadow-sm animate-pulse" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-[10px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                Laporan Harian Teknisi
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-sm">
                Input Laporan Harian
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/80 font-medium mt-0.5 max-w-md">
                Isi dan laporkan perkembangan pekerjaan Anda untuk hari ini
                secara akurat.
              </p>
            </div>
          </div>

          {/* SISI KANAN: Badge Progress Glassmorphism Interaktif */}
          <div className="bg-black/20 backdrop-blur-xl border border-white/15 px-5 py-3.5 rounded-2xl flex items-center gap-5 shadow-inner transition-all duration-300 group-hover:border-white/25 group-hover:bg-black/25 w-full sm:w-auto justify-between sm:justify-start">
            <div className="text-left">
              <div className="text-[10px] uppercase tracking-wider font-extrabold text-rose-200/90 flex items-center gap-1">
                <span>Progress</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-baseline gap-1">
                {progressPersen}
                <span className="text-sm font-bold text-rose-300">%</span>
              </div>
            </div>

            <div className="h-9 w-px bg-gradient-to-b from-white/0 via-white/20 to-white/0" />

            <div className="text-right sm:text-left">
              <div className="text-[10px] font-bold text-rose-200/80 uppercase tracking-wider">
                Status Tugas
              </div>
              <div className="text-xs sm:text-sm font-extrabold text-white mt-0.5">
                <span className="text-emerald-300">{tugasSelesaiCount}</span>{" "}
                <span className="text-white/60">/</span> {totalTugas}{" "}
                <span className="font-medium text-white/80">selesai</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bagian Ganti Project */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#800020]" /> Pilih Project
          </h2>

          {selectedProject && (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                selectedProject.whatsappGroupUrl
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              {selectedProject.whatsappGroupUrl
                ? "Grup WA Terhubung"
                : "Grup WA Belum Diisi"}
            </span>
          )}
        </div>

        <form
          action={handleProjectChange}
          className="flex flex-col sm:flex-row gap-3 items-end"
        >
          <div className="w-full flex-1">
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              Project Anda
            </label>
            <div className="relative">
              <select
                name="projectIdDisplay"
                defaultValue={selectedProjectId}
                required
                className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none cursor-pointer appearance-none"
              >
                {myProjects.map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.namaProject || p.nama || p.id}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-2xl text-xs font-bold transition shrink-0 shadow-sm active:scale-95"
          >
            Muat Project
          </button>
        </form>
      </div>

      {/* Form Client Interaktif dengan fitur Pop-up & Animasi */}
      <InputLaporanFormClient
        selectedProjectId={selectedProjectId}
        formattedDefaultDate={formattedDefaultDate}
        progressPersen={progressPersen}
        tugasSelesaiCount={tugasSelesaiCount}
        totalTugas={totalTugas}
        groupedPekerjaan={groupedPekerjaan}
        divisiName={sessionData?.divisi || "Umum"}
      />
    </div>
  );
}
