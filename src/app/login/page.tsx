"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/app/actions/auth";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  FileText,
  Users,
  ArrowRight,
  AlertCircle,
  ChevronDown,
  Info,
} from "lucide-react";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);
  const [showInfoSlide, setShowInfoSlide] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-[#1a0007] to-[#38000e] flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative overflow-hidden">
      {/* Background Glow Accents Modern */}
      <div className="absolute -top-48 -left-48 h-[30rem] w-[30rem] rounded-full bg-rose-600/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute -bottom-48 -right-48 h-[30rem] w-[30rem] rounded-full bg-rose-950/30 blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md z-10 space-y-4">
        {/* ================= TOMBOL BUKA-TUTUP SLIDE INFORMASI ================= */}
        <div className="bg-white/[0.07] backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl transition-all duration-300">
          <button
            type="button"
            onClick={() => setShowInfoSlide(!showInfoSlide)}
            className="w-full px-5 py-3.5 flex items-center justify-between text-rose-100/90 hover:text-white transition-colors cursor-pointer group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/20 group-hover:bg-rose-500/20 transition-colors">
                <Info className="h-3.5 w-3.5 text-rose-300" />
              </div>
              <span className="text-xs font-semibold tracking-wide">
                {showInfoSlide
                  ? "Tutup Informasi Sistem"
                  : "Tentang Sistem Pelaporan"}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-rose-300 transition-transform duration-300 ${
                showInfoSlide ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Konten Slide Collapsible */}
          <div
            className={`transition-all duration-300 ease-in-out overflow-hidden ${
              showInfoSlide
                ? "max-h-[450px] opacity-100 p-5 pt-0"
                : "max-h-0 opacity-0 px-5 py-0"
            }`}
          >
            <div className="space-y-3.5 border-t border-white/10 pt-4 text-white">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-medium text-rose-200 border border-white/10">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Sistem Pelaporan Terpadu
              </div>

              <h2 className="text-base font-bold tracking-tight text-white leading-snug">
                Laporan Kerja Lebih Cepat & Terstruktur
              </h2>

              <p className="text-rose-100/70 text-xs leading-relaxed font-normal">
                ANSELLAPOR membantu tim teknis dalam melaporkan pekerjaan,
                memantau progres project, dan mengelola data secara terpusat.
              </p>

              {/* Feature Badges Modern */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1 text-center">
                  <ShieldCheck className="h-3.5 w-3.5 text-rose-300 mx-auto" />
                  <div className="text-[10px] font-medium text-rose-100/90">
                    Monitoring
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1 text-center">
                  <FileText className="h-3.5 w-3.5 text-rose-300 mx-auto" />
                  <div className="text-[10px] font-medium text-rose-100/90">
                    Terstruktur
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1 text-center">
                  <Users className="h-3.5 w-3.5 text-rose-300 mx-auto" />
                  <div className="text-[10px] font-medium text-rose-100/90">
                    Kolaborasi
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= KARTU UTAMA FORM LOGIN ================= */}
        <div className="bg-white/95 backdrop-blur-2xl p-8 sm:p-9 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/20 space-y-6">
          {/* Logo Kombinasi (Ikon 'A' & Teks Tipografi Sesuai Lampiran) */}
          <div className="flex flex-col items-center text-center space-y-3 pb-5 border-b border-gray-100">
            {/* Ikon Logo A */}
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/50 border border-rose-100 p-2.5 flex items-center justify-center shadow-sm">
              <svg
                viewBox="0 0 500 500"
                className="w-full h-full drop-shadow-sm"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M250 40C250 40 140 230 80 340C40 415 100 460 160 460H210C240 460 260 440 270 410C280 380 310 320 310 320L380 460H440C490 460 520 415 480 340C420 230 310 40 310 40H250Z"
                  fill="#800020"
                />
              </svg>
            </div>

            {/* Teks Logo Tipografi */}
            <div className="space-y-0.5">
              <h1 className="text-xl font-black tracking-wider text-gray-900">
                ANSELLAPOR
              </h1>
              <p className="text-[10px] text-gray-400 font-semibold tracking-widest uppercase">
                Work Report System
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-bold tracking-tight text-gray-900">
              Masuk ke Akun Anda
            </h2>
            <p className="text-xs text-gray-500 font-normal leading-relaxed">
              Gunakan kredensial Anda untuk melanjutkan ke sistem.
            </p>
          </div>

          {/* Error Message Modern */}
          {state?.error && (
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-rose-50 border border-rose-200/60 text-xs text-rose-900 font-medium animate-shake">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{state.error}</span>
            </div>
          )}

          {/* Form Login */}
          <form action={formAction} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-700 tracking-wide uppercase">
                Username
              </label>
              <div className="relative group">
                <input
                  type="text"
                  name="username"
                  required
                  placeholder="Masukkan username"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within:text-[#800020] transition-colors pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-gray-700 tracking-wide uppercase">
                Password
              </label>
              <div className="relative group">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  required
                  placeholder="Masukkan password"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-11 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within:text-[#800020] transition-colors pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#800020] to-[#500010] hover:opacity-95 text-white text-xs font-bold py-3.5 px-6 rounded-2xl transition-all shadow-lg shadow-rose-950/20 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:hover:scale-100 cursor-pointer mt-2"
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  Memproses...
                </span>
              ) : (
                <>
                  <span>Masuk Sistem</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Info Card Box Footer */}
          <div className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-100/80 flex items-start gap-3">
            <ShieldCheck className="h-4 w-4 text-[#800020] shrink-0 mt-0.5" />
            <p className="text-[11px] text-gray-600 font-normal leading-relaxed">
              Pastikan Anda menggunakan akun resmi yang terdaftar di sistem{" "}
              <span className="font-bold text-[#800020]">ANSELLAPOR</span>.
            </p>
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="text-center text-[11px] text-rose-200/50 font-medium pt-1">
          PT Ansell Jaya Indonesia &bull; Technician Reporting System
        </div>
      </div>
    </div>
  );
}
