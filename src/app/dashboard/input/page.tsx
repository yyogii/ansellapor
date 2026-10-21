"use client";

import { useState } from "react";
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
  X,
} from "lucide-react";

export default function InputLaporanPage({
  searchParams,
}: {
  searchParams: { projectId?: string };
}) {
  // Properti data dari server bisa diteruskan atau diambil via props jika diubah ke client/server hybrid.
  // Di sini kita gunakan struktur interaktif dengan state untuk pop-up animasi.

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    const result = await submitLaporanHarian(formData);

    setIsSubmitting(false);

    if (result.success) {
      setShowModal(true);
    } else {
      setErrorMessage(result.error || "Terjadi kesalahan.");
    }
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16 px-4 sm:px-6 relative">
      {/* MODAL / POP UP BERANIMASI FADE IN FADE OUT DENGAN MASKOT AYAM ADMIN */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-opacity duration-300 animate-fadeIn">
          <div className="bg-white rounded-[32px] p-8 max-w-md w-full mx-4 text-center shadow-2xl border border-gray-100 transform transition-all duration-300 scale-100 animate-scaleUp relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-rose-100 rounded-full blur-2xl pointer-events-none" />

            {/* Gambar Maskot Ayam Admin */}
            <div className="w-36 h-36 mx-auto mb-4 relative drop-shadow-xl animate-bounce">
              <img
                src="/ayam-admin.png"
                alt="Maskot Ayam Admin"
                className="w-full h-full object-contain"
              />
            </div>

            <h3 className="text-xl font-black text-gray-900 tracking-tight">
              Laporan Berhasil Dikirim!
            </h3>

            <p className="text-xs sm:text-sm text-gray-600 mt-3 leading-relaxed font-medium">
              "Terima Kasih, Laporan pekerjaan anda telah kami terima, Stay Safe
              and Stay Healty. Semangatt!!"
            </p>

            <div className="mt-7">
              <button
                onClick={() => {
                  setShowModal(false);
                  window.location.href = "/dashboard/history";
                }}
                className="w-full bg-[#800020] hover:bg-[#6a001b] text-white py-3.5 rounded-2xl font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#800020]/25 transition active:scale-95"
              >
                Lihat History Laporan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Jika ada error (misal: Tanggal sudah diisi) */}
      {errorMessage && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-5 py-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-3 shadow-sm animate-shake">
          <AlertCircle className="w-5 h-5 text-[#800020] shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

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
      </div>

      {/* FORM UTAMA */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* CHECKLIST PEKERJAAN (DENGAN TEKS CHECKBOX BOLD) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-[#800020]" />
              1. Checklist Pekerjaan Teknisi
            </h2>
          </div>
          <p className="text-xs text-gray-500">
            Centang tugas dan pilih status penyelesaiannya untuk hari ini.
          </p>

          {/* Contoh Tampilan Item Tugas dengan Checkbox Bold */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-gray-50/70 rounded-2xl border border-gray-200/60 hover:border-gray-300 transition">
              <div className="flex items-center gap-3 flex-1">
                <input
                  type="checkbox"
                  name="pekerjaanIds"
                  value="contoh-id-pekerjaan"
                  className="w-4 h-4 text-[#800020] rounded border-gray-300 focus:ring-[#800020] cursor-pointer"
                />
                {/* Checkbox dan teks dibuat Bold */}
                <span className="text-xs font-bold text-gray-900 flex-1 leading-relaxed">
                  Pemasangan Rangka Utama & Instalasi Modul
                </span>
              </div>
              <div className="shrink-0 self-end sm:self-auto">
                <select
                  name="status_contoh"
                  defaultValue="SEDANG_DIKERJAKAN"
                  className="text-[11px] bg-white border border-gray-200 rounded-xl px-3 py-1.5 font-bold text-gray-800 shadow-sm cursor-pointer"
                >
                  <option value="SEDANG_DIKERJAKAN">Sedang Dikerjakan</option>
                  <option value="SELESAI">Selesai</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 2. KENDALA PEKERJAAN */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2 border-b border-gray-100 pb-3">
            <AlertCircle className="w-4 h-4 text-amber-500" /> 2. Kendala
            Pekerjaan
          </h2>
          <textarea
            name="kendala"
            rows={3}
            placeholder="Tuliskan kendala yang dihadapi di lapangan jika ada..."
            className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl p-4 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] outline-none resize-none"
          ></textarea>
        </div>

        {/* 3. DOKUMENTASI FOTO */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 flex items-center gap-2 border-b border-gray-100 pb-3">
            <Upload className="w-4 h-4 text-[#800020]" /> 3. Dokumentasi Foto
            Lapangan
          </h2>
          <input
            type="file"
            name="fotoDokumentasi"
            accept="image/*"
            multiple
            className="w-full text-xs text-gray-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#800020]/10 file:text-[#800020] cursor-pointer"
          />
        </div>

        {/* TOMBOL SUBMIT */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto bg-[#800020] hover:bg-[#6a001b] text-white px-10 py-4 rounded-2xl font-bold text-sm shadow-xl shadow-[#800020]/25 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <span>
              {isSubmitting ? "Mengirim Laporan..." : "Kirim Laporan Harian"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
