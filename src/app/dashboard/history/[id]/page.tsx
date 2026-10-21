import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
  FileText,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export default async function DetailHistoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;
  const laporanId = resolvedParams.id;

  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId;

  let laporan: any = null;

  try {
    laporan = await db.laporanHarian.findFirst({
      where: {
        id: laporanId,
        ...(userId ? { teknisiId: userId } : {}),
      },
      include: {
        project: true,
        teknisi: true,
        detailPekerjaan: {
          include: {
            masterPekerjaan: true,
          },
        },
      },
    });
  } catch (err) {
    console.error("Gagal mengambil detail laporan:", err);
  }

  if (!laporan) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto py-20 text-center px-4">
        <div className="w-16 h-16 bg-rose-50 text-[#800020] rounded-3xl flex items-center justify-center mx-auto shadow-inner border border-rose-100">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-black text-gray-900 tracking-tight">
            Laporan Tidak Ditemukan
          </h1>
          <p className="text-xs text-gray-500 max-w-sm mx-auto font-medium">
            Data laporan harian tidak tersedia atau Anda tidak memiliki hak
            akses ke laporan ini.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/dashboard/history"
            className="inline-flex items-center gap-2 bg-[#800020] hover:bg-[#6a001b] text-white px-6 py-3 rounded-2xl text-xs font-black shadow-lg shadow-[#800020]/20 transition active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" /> Kembali ke History
          </Link>
        </div>
      </div>
    );
  }

  const tanggalFormatted = new Date(laporan.tanggalLaporan).toLocaleDateString(
    "id-ID",
    {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );

  const fotoList: string[] = laporan.fotoDokumentasi
    ? laporan.fotoDokumentasi.split(",").map((url: string) => url.trim())
    : [];

  const namaProject =
    laporan.project?.namaProject || laporan.project?.nama || "Project Lapangan";

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-16 px-4 sm:px-6">
      {/* Top Navigation & ID Badge */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <Link
          href="/dashboard/history"
          className="inline-flex items-center gap-2 text-xs font-black text-gray-700 hover:text-white bg-white hover:bg-[#800020] border border-gray-200 px-4.5 py-3 rounded-2xl transition-all duration-300 shadow-sm active:scale-95 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Kembali ke History</span>
        </Link>

        <div className="inline-flex items-center gap-2 text-xs bg-rose-50 text-[#800020] border border-rose-100/80 px-4 py-2.5 rounded-2xl font-black shadow-sm">
          <ShieldCheck className="w-4 h-4 text-[#800020]" />
          <span>ID Laporan:</span>{" "}
          <span className="font-mono font-bold bg-white/60 px-2 py-0.5 rounded-lg border border-rose-100">
            {laporan.id.slice(0, 10)}...
          </span>
        </div>
      </div>

      {/* 1. MODERN MAROON GRADIENT BANNER HEADER (SELARAS DENGAN INPUT & HISTORY) */}
      <div className="group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#800020] via-[#6e001b] to-[#4a0013] p-6 sm:p-8 text-white shadow-[0_20px_50px_rgba(128,0,32,0.25)] border border-rose-500/20 transition-all duration-500 space-y-6">
        {/* Motif Background Geometric / Pattern Subtle */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255,255,255,0.8) 1px, transparent 0)`,
            backgroundSize: "24px 24px",
          }}
        />

        {/* Dynamic Glow Orbs (Aksen Cahaya Latar) */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-rose-500/20 rounded-full blur-3xl pointer-events-none group-hover:bg-rose-500/30 transition-all duration-700" />
        <div className="absolute left-1/3 -bottom-16 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -top-10 w-40 h-40 bg-white/10 rounded-full blur-xl pointer-events-none" />

        {/* Pola Linier Diagonal Transparan */}
        <div className="absolute inset-0 bg-[linear-gradient(115deg,transparent_40%,rgba(255,255,255,0.05)_45%,rgba(255,255,255,0.1)_50%,transparent_55%)] pointer-events-none group-hover:translate-x-full transition-transform duration-1000 ease-out" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="p-3.5 sm:p-4 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] shrink-0">
              <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-rose-100" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/15 text-[10px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" /> Detail Laporan
                Lapangan
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-sm">
                {namaProject}
              </h1>
              <p className="text-xs sm:text-sm text-rose-100/90 flex items-center gap-1.5 mt-1 font-semibold">
                <Calendar className="w-4 h-4 text-rose-300" />{" "}
                {tanggalFormatted}
              </p>
            </div>
          </div>
        </div>

        {/* Grid Info Ringkas dalam Banner Glassmorphism */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 relative z-10 border-t border-white/15">
          <div className="bg-black/20 backdrop-blur-xl p-4 rounded-2xl border border-white/15 shadow-inner">
            <span className="text-[10px] tracking-wider uppercase text-rose-200/80 block mb-1 font-extrabold">
              Lokasi Project
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-rose-300 shrink-0" />
              <span className="truncate">{laporan.project?.lokasi || "-"}</span>
            </span>
          </div>

          <div className="bg-black/20 backdrop-blur-xl p-4 rounded-2xl border border-white/15 shadow-inner">
            <span className="text-[10px] tracking-wider uppercase text-rose-200/80 block mb-1 font-extrabold">
              Durasi Jam Kerja
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{laporan.jamKerja} Jam Kerja</span>
            </span>
          </div>

          <div className="bg-black/20 backdrop-blur-xl p-4 rounded-2xl border border-white/15 shadow-inner">
            <span className="text-[10px] tracking-wider uppercase text-rose-200/80 block mb-1 font-extrabold">
              Tenaga Bantu (Helper)
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-rose-300 shrink-0" />
              <span>{laporan.jumlahTenagaBantu} Orang Helper</span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. RINCIAN PEKERJAAN DILAPORKAN */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-5 hover:shadow-md transition-all">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#800020]" /> Rincian
            Pekerjaan Dilaporkan
          </h2>
          <span className="text-xs bg-rose-50 text-[#800020] px-3.5 py-1.5 rounded-xl font-extrabold border border-rose-100">
            Total: {laporan.detailPekerjaan?.length || 0} Tugas
          </span>
        </div>

        <div className="space-y-3 pt-1">
          {laporan.detailPekerjaan && laporan.detailPekerjaan.length > 0 ? (
            laporan.detailPekerjaan.map((detail: any, index: number) => {
              const isDone = detail.isCompleted;
              return (
                <div
                  key={detail.id}
                  className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-2xl border transition-all duration-200 gap-3 ${
                    isDone
                      ? "bg-emerald-50/50 border-emerald-200/60"
                      : "bg-amber-50/50 border-amber-200/60"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 shadow-sm ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : "bg-amber-500 text-white"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <span className="text-xs sm:text-sm font-extrabold text-gray-900 block leading-relaxed">
                        {detail.masterPekerjaan?.namaTugas || "Tugas Lapangan"}
                      </span>
                      <span className="text-gray-400 text-[11px] font-semibold">
                        Kategori:{" "}
                        <span className="text-gray-700 font-bold">
                          {detail.masterPekerjaan?.subKategori ||
                            detail.masterPekerjaan?.kategori ||
                            "-"}
                        </span>
                      </span>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-extrabold text-xs shadow-sm ${
                      isDone
                        ? "bg-emerald-600 text-white"
                        : "bg-amber-100 text-amber-800 border border-amber-200/60"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                    )}
                    {isDone ? "Selesai" : "Sedang Dikerjakan"}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="text-center py-10 text-gray-400 text-xs bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
              Tidak ada checklist pekerjaan tercatat.
            </div>
          )}
        </div>
      </div>

      {/* 3. CATATAN KENDALA LAPANGAN */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 hover:shadow-md transition-all">
        <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800 border-b border-gray-100 pb-4 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-amber-500" /> Catatan Kendala
          Lapangan
        </h2>
        <div className="bg-amber-50/80 border border-amber-200/70 p-5 rounded-2xl text-xs sm:text-sm text-amber-950 leading-relaxed font-semibold">
          {laporan.laporanKendala
            ? laporan.laporanKendala
            : "Tidak ada kendala yang dilaporkan pada hari ini."}
        </div>
      </div>

      {/* 4. DOKUMENTASI FOTO LAPANGAN */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4 hover:shadow-md transition-all">
        <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-gray-800 border-b border-gray-100 pb-4 flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-[#800020]" /> Dokumentasi Foto
          Lapangan
        </h2>

        {fotoList.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-1">
            {fotoList.map((url, idx) => (
              <a
                key={idx}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block aspect-video rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 shadow-sm hover:shadow-lg transition-all duration-300"
              >
                <img
                  src={url}
                  alt={`Dokumentasi ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3.5 text-white text-xs font-black">
                  <span>Perbesar Foto #{idx + 1}</span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-gray-50/70 rounded-2xl border border-dashed border-gray-200 space-y-2">
            <ImageIcon className="w-8 h-8 text-gray-300 mx-auto" />
            <p className="text-xs text-gray-400 font-semibold">
              Tidak ada foto dokumentasi yang diunggah pada hari ini.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
