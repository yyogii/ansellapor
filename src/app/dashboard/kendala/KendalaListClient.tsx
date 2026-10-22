"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  MapPin,
  Send,
  CheckCircle2,
  Clock,
  UserCheck,
  Sparkles,
  FileText,
  X,
  Info,
} from "lucide-react";

interface ProjectItem {
  id: string;
  nama: string;
  lokasi: string;
}

interface KendalaItem {
  id: string;
  projectId: string;
  tanggal: string;
  lokasi: string;
  deskripsiKendala: string;
  status: string;
  catatanAdmin?: string | null;
  teknisiId: string;
  namaPelapor: string;
  sumber: "LAPORAN_KENDALA" | "LAPORAN_HARIAN";
}

interface KendalaListClientProps {
  projects: ProjectItem[];
  daftarKendala: KendalaItem[];
  teknisi: {
    id: string;
    nama: string;
  };
  currentProjectId: string;
  createKendalaAction: (formData: {
    projectId: string;
    lokasi: string;
    catatanKendala: string;
  }) => Promise<void>;
}

export default function KendalaListClient({
  projects,
  daftarKendala,
  teknisi,
  currentProjectId,
  createKendalaAction,
}: KendalaListClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Form State
  const [lokasi, setLokasi] = useState("");
  const [catatanKendala, setCatatanKendala] = useState("");

  // Modal Pop-Up Success State
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Handle Pilih Project
  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newProjectId = e.target.value;
    startTransition(() => {
      router.push(`/dashboard/kendala?projectId=${newProjectId}`);
    });
  };

  // Handle Submit Form Kendala
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lokasi.trim() || !catatanKendala.trim()) return;

    startTransition(async () => {
      try {
        await createKendalaAction({
          projectId: currentProjectId,
          lokasi,
          catatanKendala,
        });

        // Reset Form
        setLokasi("");
        setCatatanKendala("");

        // Tampilkan Modal Pop-up Sukses Interaktif
        setShowSuccessModal(true);
      } catch (err) {
        console.error("Gagal mengirim kendala:", err);
      }
    });
  };

  const selectedProject = projects.find((p) => p.id === currentProjectId);

  return (
    <div className="space-y-6 pb-12">
      {/* ================= BANNER HEADER MAROON GLASSMORPHISM ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#800020] via-[#500010] to-[#2B0009] p-6 sm:p-8 text-white shadow-2xl border border-white/10">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold tracking-widest text-rose-200 border border-white/10 uppercase">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-300" />
              Sistem Pelaporan Kendala Lapangan
            </div>
            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              Laporan Kendala Lapangan
            </h1>
            <p className="max-w-xl text-xs font-normal text-rose-100/80 leading-relaxed">
              Laporkan hambatan teknis, kerusakan alat, atau material bermasalah
              secara langsung agar tim admin & supervisor dapat segera memproses
              tindakan penanganan.
            </p>
          </div>

          {/* SELECTOR PROJECT DROP DOWN */}
          <div className="shrink-0 w-full md:w-auto">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-rose-200 mb-1.5">
              Pilih Project Aktif:
            </label>
            <div className="relative">
              <select
                value={currentProjectId}
                onChange={handleProjectChange}
                disabled={isPending}
                className="w-full md:w-64 appearance-none rounded-2xl border border-white/20 bg-white/10 py-3 pl-10 pr-10 text-xs font-bold text-white shadow-lg backdrop-blur-md outline-none focus:border-rose-300 focus:bg-white/20 transition cursor-pointer"
              >
                {projects.map((p) => (
                  <option
                    key={p.id}
                    value={p.id}
                    className="bg-[#1a0007] text-white"
                  >
                    {p.nama}
                  </option>
                ))}
              </select>
              <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-300 pointer-events-none" />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-rose-200 pointer-events-none">
                ▼
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= GRID FORM & DAFTAR KENDALA ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* FORM BUAT KENDALA BARU (4 COLUMNS) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-xl border border-slate-100 space-y-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 border border-rose-100 text-[#800020]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Input Kendala Baru
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                Project:{" "}
                <span className="font-bold text-[#800020]">
                  {selectedProject?.nama}
                </span>
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                Lokasi / Area Kendala <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={lokasi}
                  onChange={(e) => setLokasi(e.target.value)}
                  placeholder="Contoh: Area Inlet Lantai 2, Panel Utama, dll"
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 pl-10 pr-4 py-3 text-xs text-slate-900 font-medium placeholder:text-slate-400 focus:bg-white focus:border-[#800020] focus:ring-4 focus:ring-[#800020]/10 outline-none transition"
                />
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                Detail Catatan Kendala <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                required
                value={catatanKendala}
                onChange={(e) => setCatatanKendala(e.target.value)}
                placeholder="Jelaskan kendala secara mendetail (misal: kabel terbakar, kurang baut 8mm, panel mati total)..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs text-slate-900 font-medium placeholder:text-slate-400 focus:bg-white focus:border-[#800020] focus:ring-4 focus:ring-[#800020]/10 outline-none transition resize-none"
              />
            </div>

            <div className="p-3 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-start gap-2.5">
              <Info className="h-4 w-4 text-[#800020] shrink-0 mt-0.5" />
              <p className="text-[10px] text-slate-600 font-medium leading-relaxed">
                Pelapor resmi:{" "}
                <span className="font-bold text-slate-900">{teknisi.nama}</span>
                . Laporan Anda hanya dapat diakses oleh Anda dan Tim Admin
                ANSELLAPOR.
              </p>
            </div>

            <button
              type="submit"
              disabled={isPending || !lokasi.trim() || !catatanKendala.trim()}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#800020] to-[#500010] hover:opacity-95 text-white text-xs font-bold py-3.5 px-6 rounded-2xl transition-all shadow-lg shadow-rose-950/20 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Mengirimkan Laporan...
                </span>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Kirim Laporan Kendala</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* RIWAYAT KENDALA (7 COLUMNS) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-xl border border-slate-100 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Riwayat Kendala Lapangan
                </h2>
                <p className="text-[11px] text-slate-500 font-medium">
                  Menampilkan {daftarKendala.length} laporan kendala terdaftar
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-[10px] font-bold text-[#800020] border border-rose-100">
              <Sparkles className="h-3 w-3" />
              Sistem Terfilter
            </span>
          </div>

          {/* LIST LAPORAN KENDALA */}
          {daftarKendala.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              </div>
              <h3 className="text-xs font-bold text-slate-800">
                Tidak Ada Kendala Lapangan
              </h3>
              <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                Belum ada catatan kendala yang dilaporkan untuk project ini.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
              {daftarKendala.map((item) => {
                const isHarian = item.sumber === "LAPORAN_HARIAN";
                return (
                  <div
                    key={item.id}
                    className="group relative rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 hover:bg-white hover:border-rose-200 hover:shadow-md transition-all space-y-3"
                  >
                    {/* CARD HEADER */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[9px] font-extrabold uppercase ${
                              isHarian
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-rose-100 text-rose-900 border border-rose-200"
                            }`}
                          >
                            {isHarian
                              ? "Dari Laporan Harian"
                              : "Kendala Khusus"}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            • {item.tanggal}
                          </span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 pt-1">
                          <MapPin className="h-3.5 w-3.5 text-[#800020] shrink-0" />
                          {item.lokasi}
                        </h4>
                      </div>

                      {/* STATUS BADGE */}
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                          item.status === "SELESAI"
                            ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                            : item.status === "PROSES"
                              ? "bg-blue-100 text-blue-800 border border-blue-200"
                              : "bg-rose-100 text-rose-800 border border-rose-200"
                        }`}
                      >
                        {item.status === "SELESAI" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {item.status}
                      </span>
                    </div>

                    {/* CATATAN KENDALA */}
                    <div className="rounded-xl bg-white p-3 border border-slate-200/60 text-xs text-slate-700 font-medium leading-relaxed">
                      "{item.deskripsiKendala}"
                    </div>

                    {/* FOOTER METADATA */}
                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium pt-1 border-t border-slate-200/50">
                      <div className="flex items-center gap-1 text-slate-600">
                        <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          Pelapor:{" "}
                          <strong className="text-slate-800">
                            {item.namaPelapor}
                          </strong>
                        </span>
                      </div>

                      {item.catatanAdmin && (
                        <div className="text-rose-900 font-semibold italic bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                          Respon Admin: {item.catatanAdmin}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL POP-UP SUKSES INTERAKTIF DENGAN MASKOT AYAM ANSELLAPOR             */}
      {/* ========================================================================= */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 sm:p-7 text-center shadow-2xl border border-rose-100 space-y-5 animate-scaleUp">
            {/* TOMBOL CLOSE */}
            <button
              onClick={() => setShowSuccessModal(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X className="h-4 w-4" />
            </button>

            {/* MASKOT AYAM ANSELLAPOR DENGAN ANIMASI INTERAKTIF */}
            <div className="relative mx-auto flex h-28 w-28 items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-rose-100/60 animate-ping opacity-75" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-[#800020] to-[#500010] p-3 shadow-xl shadow-rose-900/30">
                {/* SVG Mascot Ayam Teknisi ANSELLAPOR */}
                <svg
                  viewBox="0 0 200 200"
                  className="h-full w-full drop-shadow-md animate-bounce"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Jengger Merah */}
                  <path
                    d="M100 25C92 25 88 15 80 20C72 25 75 35 75 35C75 35 65 35 65 45C65 55 78 55 78 55H122C122 55 135 55 135 45C135 35 125 35 125 35C125 35 128 25 120 20C112 15 108 25 100 25Z"
                    fill="#E11D48"
                  />
                  {/* Kepala & Badan Ayam (Kuning) */}
                  <circle cx="100" cy="90" r="45" fill="#FACC15" />
                  <path
                    d="M60 115C60 115 45 155 100 155C155 155 140 115 140 115H60Z"
                    fill="#EAB308"
                  />
                  {/* Helm Safety Merah Maroon */}
                  <path
                    d="M58 80C58 55 77 40 100 40C123 40 142 55 142 80H58Z"
                    fill="#800020"
                  />
                  <rect
                    x="52"
                    y="76"
                    width="96"
                    height="8"
                    rx="4"
                    fill="#A50032"
                  />
                  {/* Mata & Paruh */}
                  <circle cx="85" cy="85" r="5" fill="#1E293B" />
                  <circle cx="115" cy="85" r="5" fill="#1E293B" />
                  <circle cx="87" cy="83" r="2" fill="white" />
                  <circle cx="117" cy="83" r="2" fill="white" />
                  <polygon points="100,90 90,102 110,102" fill="#F97316" />
                  {/* Kunci Pas / Alat Teknisi */}
                  <path
                    d="M135 120L155 140M150 120L130 140"
                    stroke="#1E293B"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* TEXT PESAN KONFIRMASI */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Laporan Berhasil Terkirim
              </div>
              <h3 className="text-base font-black text-slate-900 leading-snug">
                Laporan Anda Telah Kami Terima
              </h3>
              <p className="text-xs text-slate-600 font-medium leading-relaxed">
                Tim Admin & Supervisor akan segera meninjau kendala ini dan
                memproses tindakan penanganan di lapangan.
              </p>
            </div>

            {/* TOMBOL AKSI */}
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full bg-[#800020] hover:bg-[#600018] text-white text-xs font-bold py-3 px-5 rounded-2xl shadow-lg transition active:scale-95 cursor-pointer"
            >
              Oke, Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
