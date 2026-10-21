import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { FileSpreadsheet, Calendar, ChevronDown } from "lucide-react";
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
      {/* HEADER UTAMA */}
      <div className="bg-gradient-to-r from-[#800020] via-[#990026] to-[#600018] p-6 sm:p-8 rounded-3xl shadow-xl text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3.5 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/15 shadow-inner">
            <FileSpreadsheet className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Input Laporan Harian
            </h1>
            <p className="text-xs sm:text-sm text-red-100/80 mt-1">
              Isi dan laporkan perkembangan pekerjaan Anda untuk hari ini.
            </p>
          </div>
        </div>

        {/* Badge Progress Header */}
        <div className="bg-white/10 backdrop-blur-md border border-white/20 px-5 py-3 rounded-2xl flex items-center gap-4 relative z-10 w-full sm:w-auto justify-between sm:justify-start">
          <div className="text-left">
            <div className="text-[10px] uppercase tracking-wider font-bold text-red-200">
              Progress
            </div>
            <div className="text-xl font-black">{progressPersen}%</div>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div className="text-xs text-red-100">
            <span className="font-bold">{tugasSelesaiCount}</span> dari{" "}
            {totalTugas} selesai
          </div>
        </div>
      </div>

      {/* Bagian Ganti Project */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
        <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#800020]" /> Pilih Project
        </h2>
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
