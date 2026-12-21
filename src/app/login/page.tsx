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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#52081a_0%,#24040c_55%,#120105_100%)] p-4 font-sans sm:p-6">
      {/* Subtle maroon radial glow */}
      <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[34rem] -translate-x-1/2 rounded-full bg-rose-500/15 blur-[130px]" />

      <div className="z-10 w-full max-w-[440px] space-y-4">
        {/* ================= TOMBOL BUKA-TUTUP SLIDE INFORMASI ================= */}
        <div className="overflow-hidden rounded-2xl border border-slate-300/20 bg-gradient-to-r from-[#2c0812]/95 via-[#3b0b18]/95 to-[#22050d]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_35px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300">
          <button
            type="button"
            onClick={() => setShowInfoSlide(!showInfoSlide)}
            className="group flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-slate-100 transition-colors hover:text-white"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-300/25 bg-[#5a0d22]/80 transition-colors group-hover:bg-[#73112c]">
                <Info className="h-3.5 w-3.5 text-rose-200" />
              </div>
              <span className="text-xs font-semibold tracking-wide">
                {showInfoSlide
                  ? "Tutup Informasi Sistem"
                  : "Tentang Sistem Pelaporan"}
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-slate-300 transition-transform duration-300 ${
                showInfoSlide ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Konten Slide Collapsible */}
          <div
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              showInfoSlide
                ? "max-h-[450px] p-5 pt-0 opacity-100"
                : "max-h-0 px-5 py-0 opacity-0"
            }`}
          >
            <div className="space-y-3.5 border-t border-slate-300/15 pt-4 text-white">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-300/20 bg-white/[0.06] px-3 py-1 text-[10px] font-medium text-rose-100">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Sistem Pelaporan Terpadu
              </div>

              <h2 className="text-base font-bold leading-snug tracking-tight text-white">
                Laporan Kerja Lebih Cepat &amp; Terstruktur
              </h2>

              <p className="text-xs font-normal leading-relaxed text-slate-300">
                ANSELLAPOR membantu tim teknis dalam melaporkan pekerjaan,
                memantau progres project, dan mengelola data secara terpusat.
              </p>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="space-y-1 rounded-xl border border-slate-300/15 bg-black/25 p-2.5 text-center">
                  <ShieldCheck className="mx-auto h-3.5 w-3.5 text-rose-300" />
                  <div className="text-[10px] font-medium text-slate-200">
                    Monitoring
                  </div>
                </div>
                <div className="space-y-1 rounded-xl border border-slate-300/15 bg-black/25 p-2.5 text-center">
                  <FileText className="mx-auto h-3.5 w-3.5 text-rose-300" />
                  <div className="text-[10px] font-medium text-slate-200">
                    Terstruktur
                  </div>
                </div>
                <div className="space-y-1 rounded-xl border border-slate-300/15 bg-black/25 p-2.5 text-center">
                  <Users className="mx-auto h-3.5 w-3.5 text-rose-300" />
                  <div className="text-[10px] font-medium text-slate-200">
                    Kolaborasi
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= KARTU UTAMA GUNMETAL BRUSHED SILVER ================= */}
        <div className="relative overflow-hidden rounded-[28px] border border-slate-200/45 bg-[linear-gradient(145deg,#5a5f68_0%,#2f333b_22%,#1a1d22_52%,#3a3f48_82%,#15171b_100%)] p-7 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.45),inset_0_-2px_8px_rgba(0,0,0,0.65),0_28px_75px_rgba(0,0,0,0.75)] sm:p-9">
          {/* Brushed diagonal metallic sheen */}
          <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(115deg,rgba(255,255,255,0.04)_0px,rgba(255,255,255,0.04)_1px,transparent_1px,transparent_5px),linear-gradient(125deg,rgba(255,255,255,0.22)_0%,transparent_36%,rgba(255,255,255,0.08)_62%,transparent_100%)]" />

          <div className="relative space-y-6">
            {/* Logo Kombinasi */}
            <div className="flex flex-col items-center space-y-3 border-b border-slate-200/15 pb-5 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200/60 bg-gradient-to-br from-[#8c102e] via-[#560518] to-[#260109] p-2.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_0_20px_rgba(140,16,46,0.45)]">
                <svg
                  viewBox="0 0 500 500"
                  className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M250 40C250 40 140 230 80 340C40 415 100 460 160 460H210C240 460 260 440 270 410C280 380 310 320 310 320L380 460H440C490 460 520 415 480 340C420 230 310 40 310 40H250Z"
                    fill="#f1f5f9"
                  />
                </svg>
              </div>

              <div className="space-y-0.5">
                <h1 className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-xl font-black tracking-[0.18em] text-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                  ANSELLAPOR
                </h1>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-300/80">
                  Work Report System
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight text-slate-100">
                Masuk ke Akun Anda
              </h2>
              <p className="text-xs font-normal leading-relaxed text-slate-300/80">
                Gunakan kredensial Anda untuk melanjutkan ke sistem.
              </p>
            </div>

            {/* Error Message */}
            {state?.error && (
              <div className="flex items-center gap-3 rounded-2xl border border-rose-400/40 bg-rose-950/70 p-3.5 text-xs font-medium text-rose-100">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" />
                <span>{state.error}</span>
              </div>
            )}

            {/* Form Login */}
            <form action={formAction} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-200">
                  Username
                </label>
                <div className="group relative">
                  <input
                    type="text"
                    name="username"
                    required
                    placeholder="Masukkan username"
                    className="w-full rounded-2xl border border-slate-300/30 bg-gradient-to-b from-[#17191e] to-[#23272e] py-3.5 pl-11 pr-4 text-xs font-medium text-slate-100 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.12)] outline-none transition-all placeholder:text-slate-400/80 focus:border-rose-300/70 focus:ring-2 focus:ring-rose-400/25"
                  />
                  <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-rose-200" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-slate-200">
                  Password
                </label>
                <div className="group relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    placeholder="Masukkan password"
                    className="w-full rounded-2xl border border-slate-300/30 bg-gradient-to-b from-[#17191e] to-[#23272e] py-3.5 pl-11 pr-11 text-xs font-medium text-slate-100 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6),0_1px_0_rgba(255,255,255,0.12)] outline-none transition-all placeholder:text-slate-400/80 focus:border-rose-300/70 focus:ring-2 focus:ring-rose-400/25"
                  />
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-rose-200" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                    className="absolute right-4 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-100 focus:outline-none"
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
                className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-rose-200/45 bg-gradient-to-b from-[#a30c30] via-[#6e061e] to-[#3a010e] px-6 py-3.5 text-xs font-bold tracking-wide text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_0_24px_rgba(163,12,48,0.38),0_14px_28px_rgba(0,0,0,0.55)] transition-all hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isPending ? (
                  <span className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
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
            <div className="flex items-start gap-3 rounded-2xl border border-slate-300/25 bg-gradient-to-b from-[#23272e]/90 to-[#16181d]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <p className="text-[11px] font-normal leading-relaxed text-slate-300">
                Pastikan Anda menggunakan akun resmi yang terdaftar di sistem{" "}
                <span className="font-bold text-rose-200">ANSELLAPOR</span>.
              </p>
            </div>
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="pt-1 text-center text-[11px] font-medium text-rose-200/55">
          PT Ansell Jaya Indonesia &bull; Technician Reporting System
        </div>
      </div>
    </div>
  );
}
