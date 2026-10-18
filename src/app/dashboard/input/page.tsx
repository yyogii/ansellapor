import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { submitLaporanHarian } from "./actions";
import {
  FileSpreadsheet,
  Calendar,
  Clock,
  Users,
  Upload,
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Lock,
  Sparkles,
} from "lucide-react";
import { redirect } from "next/navigation";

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

      // Ambil SELURUH laporan pada project ini untuk menghitung total akumulasi tugas yang selesai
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
        // Gabungkan seluruh detail pekerjaan dari semua laporan yang sudah masuk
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

  // Buat Set berisi ID master pekerjaan yang valid untuk project & divisi ini agar aman dari data sampah/yatim (orphan)
  const validMasterIds = new Set(masterPekerjaan.map((item) => item.id));

  const taskStatusMap: Record<
    string,
    { isSelesai: boolean; statusText: string }
  > = {};

  // Akumulasikan hanya tugas yang valid dan benar-benar terdaftar di master pekerjaan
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

      {/* Form Utama untuk Submit Laporan Harian */}
      <form action={submitLaporanHarian} className="space-y-6">
        <input type="hidden" name="projectId" value={selectedProjectId || ""} />

        {/* Informasi Waktu & Tenaga Kerja */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5 transition-all hover:shadow-md">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2 border-b border-gray-100 pb-3">
            <Clock className="w-4 h-4 text-[#800020]" /> Informasi Waktu &
            Tenaga Kerja
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Tanggal Laporan
              </label>
              <input
                type="date"
                name="tanggal"
                defaultValue={formattedDefaultDate}
                required
                max={new Date().toISOString().split("T")[0]}
                className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Jam Kerja
              </label>
              <div className="flex items-center gap-3 bg-gray-50/80 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-600 font-medium">
                <Clock className="w-4 h-4 text-gray-400 shrink-0" />
                <span>08:30 - 17:00 (Tetap)</span>
                <input type="hidden" name="jamKerja" value="8" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Jumlah Tenaga Bantu (Helper)
              </label>
              <div className="relative">
                <Users className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  name="jumlahHelper"
                  min="0"
                  placeholder="Masukkan jumlah orang"
                  className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl pl-11 pr-4 py-3 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Progress Keseluruhan Project Anda
              </label>
              <div className="bg-gradient-to-r from-red-50/50 to-orange-50/30 border border-red-100 rounded-2xl px-4 py-2.5 text-sm font-medium text-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-white border-2 border-[#800020] flex items-center justify-center text-[10px] font-black text-[#800020] shadow-sm">
                    {progressPersen}%
                  </div>
                  <span className="text-xs font-semibold text-gray-800">
                    {tugasSelesaiCount} dari {totalTugas} pekerjaan selesai
                  </span>
                </div>
                <span className="text-[10px] bg-[#800020] text-white px-2.5 py-1 rounded-full font-bold flex items-center gap-1 shadow-sm">
                  <Sparkles className="w-2.5 h-2.5" /> Realtime
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 1. Checklist Pekerjaan Teknisi */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
          <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-[#800020]" />
              1. Checklist Pekerjaan Teknisi (Divisi:{" "}
              {sessionData?.divisi || "Umum"})
            </h2>
          </div>
          <p className="text-xs text-gray-500">
            Centang tugas dan pilih status penyelesaiannya untuk hari ini. Tugas
            yang sudah dilock tidak bisa diubah.
          </p>

          <div className="space-y-3 pt-2">
            {Object.keys(groupedPekerjaan).length > 0 ? (
              Object.entries(groupedPekerjaan).map(
                ([subKat, groupData]: [string, any], index) => {
                  const totalItemsInGroup =
                    groupData.aktif.length + groupData.selesai.length;
                  return (
                    <details
                      key={subKat}
                      className="group bg-gray-50/60 border border-gray-200/80 rounded-2xl overflow-hidden transition-all duration-200 open:bg-white open:shadow-sm open:border-gray-300"
                      open={index === 0}
                    >
                      <summary className="flex items-center justify-between p-4 sm:p-5 cursor-pointer font-bold text-xs text-gray-800 select-none hover:bg-gray-100/60 transition">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-red-100 text-[#800020] flex items-center justify-center text-[10px] font-black">
                            {index + 1}
                          </span>
                          <span className="text-sm tracking-tight">
                            {subKat}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium bg-gray-200/60 px-2 py-0.5 rounded-full">
                            {groupData.selesai.length}/{totalItemsInGroup}{" "}
                            selesai
                          </span>
                        </div>
                        <ChevronDown className="w-4 h-4 text-gray-400 group-open:rotate-180 transition-transform duration-200" />
                      </summary>

                      <div className="p-4 sm:p-5 bg-white border-t border-gray-100 space-y-2.5">
                        {groupData.aktif.map((item: any) => (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-gray-50/70 rounded-2xl border border-gray-200/60 hover:bg-gray-50 hover:border-gray-300 transition"
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <input
                                type="checkbox"
                                name="pekerjaanIds"
                                value={item.id}
                                className="w-4 h-4 text-[#800020] rounded border-gray-300 focus:ring-[#800020] cursor-pointer"
                              />
                              <span className="text-xs font-semibold text-gray-800 flex-1 leading-relaxed">
                                {item.namaTugas}
                              </span>
                            </div>
                            <div className="shrink-0 self-end sm:self-auto">
                              <select
                                name={`status_${item.id}`}
                                defaultValue="SEDANG_DIKERJAKAN"
                                className="text-[11px] bg-white border border-gray-200 rounded-xl px-3 py-1.5 font-semibold text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] shadow-sm cursor-pointer"
                              >
                                <option value="SEDANG_DIKERJAKAN">
                                  Sedang Dikerjakan
                                </option>
                                <option value="SELESAI">Selesai</option>
                              </select>
                            </div>
                          </div>
                        ))}

                        {groupData.selesai.map((item: any) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3.5 bg-emerald-50/50 rounded-2xl border border-emerald-200/60"
                          >
                            <div className="flex items-center gap-3 flex-1">
                              <div className="w-4 h-4 bg-emerald-600 text-white rounded flex items-center justify-center shrink-0 shadow-sm">
                                <CheckCircle className="w-3 h-3" />
                              </div>
                              <span className="text-xs font-medium text-gray-500 line-through flex-1">
                                {item.namaTugas}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 text-emerald-700 bg-emerald-100/70 px-3 py-1 rounded-xl text-[11px] font-bold shrink-0">
                              <Lock className="w-3 h-3" /> Sudah Dilock
                            </div>
                          </div>
                        ))}
                      </div>
                    </details>
                  );
                },
              )
            ) : (
              <div className="text-center py-10 text-gray-400 text-xs bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
                Belum ada data master pekerjaan untuk project dan divisi Anda di
                database.
              </div>
            )}
          </div>
        </div>

        {/* 2. Kendala Pekerjaan */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2 border-b border-gray-100 pb-3">
            <AlertCircle className="w-4 h-4 text-amber-500" /> 2. Kendala
            Pekerjaan
          </h2>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">
              Keterangan Kendala (Hari Ini)
            </label>
            <textarea
              name="kendala"
              rows={3}
              placeholder="Tuliskan kendala yang dihadapi di lapangan jika ada..."
              className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl p-4 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none resize-none"
            ></textarea>
          </div>
        </div>

        {/* 3. Dokumentasi Foto Lapangan */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 transition-all hover:shadow-md">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#800020]" /> 3. Dokumentasi Foto
              Lapangan (Hari Ini)
            </h2>
            <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-2.5 py-0.5 rounded-full">
              Opsional
            </span>
          </div>

          <div className="border-2 border-dashed border-gray-200 hover:border-[#800020]/40 rounded-3xl p-8 text-center bg-gray-50/50 hover:bg-gray-50 transition-all group">
            <input
              type="file"
              name="fotoDokumentasi"
              accept="image/*"
              multiple
              className="w-full text-xs text-gray-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#800020]/10 file:text-[#800020] hover:file:bg-[#800020]/20 cursor-pointer"
            />
          </div>
        </div>

        {/* Tombol Aksi Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="w-full sm:w-auto bg-[#800020] hover:bg-[#6a001b] text-white px-10 py-4 rounded-2xl font-bold text-sm shadow-xl shadow-[#800020]/25 transition-all transform hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2"
          >
            <span>Kirim Laporan Harian</span>
          </button>
        </div>
      </form>
    </div>
  );
}
