import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutDashboard,
  FileSpreadsheet,
  History,
  PackageMinus,
  AlertTriangle,
  User,
  LogOut,
  Bell,
  Search,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen bg-[#F6F7F9] text-slate-900 font-sans selection:bg-[#800020] selection:text-white">
      {/* =========================================================
          SIDEBAR TEKNISI
      ========================================================== */}

      <aside className="hidden md:flex fixed inset-y-0 left-0 z-40 w-[270px] flex-col overflow-hidden border-r border-white/[0.06] bg-[#070B17] text-slate-300 shadow-[8px_0_35px_rgba(0,0,0,0.12)]">
        {/* =====================================================
            BRAND HEADER
        ====================================================== */}

        <div className="flex h-[76px] shrink-0 items-center border-b border-white/[0.06] bg-[#090E1C] px-5">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
            {/* LOGO */}

            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A50032]/40 bg-[#52001B] shadow-[0_8px_20px_rgba(128,0,32,0.18)]">
              <div className="flex h-[32px] w-[32px] items-center justify-center overflow-hidden rounded-[10px] bg-[#070B17] border border-white/[0.06]">
                <img
                  src="/logoansell.png"
                  alt="ANSELLAPOR"
                  className="h-full w-full object-contain p-1"
                />
              </div>

              {/* ONLINE DOT */}

              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090E1C] bg-emerald-400" />
            </div>

            {/* BRAND TEXT */}

            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-[16px] font-black tracking-[-0.04em] text-white">
                ANSEL
                <span className="text-[#B00035]">LAPOR</span>
              </h1>

              <div className="mt-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B00035]" />

                <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  Technician Portal
                </p>
              </div>
            </div>
          </Link>
        </div>

        {/* =====================================================
            NAVIGATION
        ====================================================== */}

        <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
          <nav className="px-3 py-5">
            {/* SECTION */}

            <div className="mb-3 px-2">
              <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-600">
                Main Menu
              </span>
            </div>

            <div className="space-y-1.5">
              {/* =================================================
                  DASHBOARD
              ================================================== */}

              <Link
                href="/dashboard"
                className="
                  group relative flex w-full items-center gap-3
                  rounded-xl px-3 py-2.5
                  text-[12px] font-semibold
                  text-slate-300
                  border border-transparent
                  transition-all duration-200
                  hover:border-[#800020]/30
                  hover:bg-[#800020]/10
                  hover:text-white
                "
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] transition-all duration-200 group-hover:border-[#A50032]/50 group-hover:bg-[#800020] group-hover:text-white">
                  <LayoutDashboard className="h-[16px] w-[16px]" />
                </span>

                <span>Dashboard</span>
              </Link>

              {/* =================================================
                  INPUT LAPORAN
              ================================================== */}

              <Link
                href="/dashboard/input"
                className="
                  group relative flex w-full items-center gap-3
                  rounded-xl px-3 py-2.5
                  text-[12px] font-semibold
                  text-slate-300
                  border border-transparent
                  transition-all duration-200
                  hover:border-[#800020]/30
                  hover:bg-[#800020]/10
                  hover:text-white
                "
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] transition-all duration-200 group-hover:border-[#A50032]/50 group-hover:bg-[#800020] group-hover:text-white">
                  <FileSpreadsheet className="h-[16px] w-[16px]" />
                </span>

                <span>Input Laporan</span>
              </Link>

              {/* =================================================
                  HISTORY LAPORAN
              ================================================== */}

              <Link
                href="/dashboard/history"
                className="
                  group relative flex w-full items-center gap-3
                  rounded-xl px-3 py-2.5
                  text-[12px] font-semibold
                  text-slate-300
                  border border-transparent
                  transition-all duration-200
                  hover:border-[#800020]/30
                  hover:bg-[#800020]/10
                  hover:text-white
                "
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] transition-all duration-200 group-hover:border-[#A50032]/50 group-hover:bg-[#800020] group-hover:text-white">
                  <History className="h-[16px] w-[16px]" />
                </span>

                <span>History Laporan</span>
              </Link>

              {/* =================================================
                  BARANG KURANG
              ================================================== */}

              <Link
                href="/dashboard/barang"
                className="
                  group relative flex w-full items-center gap-3
                  rounded-xl px-3 py-2.5
                  text-[12px] font-semibold
                  text-slate-300
                  border border-transparent
                  transition-all duration-200
                  hover:border-[#800020]/30
                  hover:bg-[#800020]/10
                  hover:text-white
                "
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] transition-all duration-200 group-hover:border-[#A50032]/50 group-hover:bg-[#800020] group-hover:text-white">
                  <PackageMinus className="h-[16px] w-[16px]" />
                </span>

                <span>Barang Kurang</span>
              </Link>

              {/* =================================================
                  LAPORAN KENDALA
              ================================================== */}

              <Link
                href="/dashboard/kendala"
                className="
                  group relative flex w-full items-center gap-3
                  rounded-xl px-3 py-2.5
                  text-[12px] font-semibold
                  text-slate-300
                  border border-transparent
                  transition-all duration-200
                  hover:border-[#800020]/30
                  hover:bg-[#800020]/10
                  hover:text-white
                "
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] transition-all duration-200 group-hover:border-[#A50032]/50 group-hover:bg-[#800020] group-hover:text-white">
                  <AlertTriangle className="h-[16px] w-[16px]" />
                </span>

                <span>Laporan Kendala</span>
              </Link>
            </div>

            {/* =================================================
                SETTINGS SECTION
            ================================================== */}

            <div className="mb-3 mt-7 px-2">
              <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-600">
                Pengaturan
              </span>
            </div>

            {/* =================================================
                PROFIL
            ================================================== */}

            <Link
              href="/dashboard/profil"
              className="
                group relative flex w-full items-center gap-3
                rounded-xl px-3 py-2.5
                text-[12px] font-semibold
                text-slate-300
                border border-transparent
                transition-all duration-200
                hover:border-[#800020]/30
                hover:bg-[#800020]/10
                hover:text-white
              "
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] transition-all duration-200 group-hover:border-[#A50032]/50 group-hover:bg-[#800020] group-hover:text-white">
                <User className="h-[16px] w-[16px]" />
              </span>

              <span>Profil Saya</span>
            </Link>
          </nav>
        </div>

        {/* =====================================================
            BOTTOM USER AREA
        ====================================================== */}

        <div className="shrink-0 border-t border-white/[0.06] bg-[#090E1C] p-3">
          {/* USER PROFILE CARD */}

          <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] p-2.5">
            {/* AVATAR */}

            <div className="relative shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A50032]/40 bg-[#52001B] text-[11px] font-black uppercase text-[#E995AB] shadow-inner">
                {session.nama?.charAt(0)?.toUpperCase() || "T"}
              </div>

              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090E1C] bg-emerald-400" />
            </div>

            {/* USER INFORMATION */}

            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-white">
                {session.nama}
              </p>

              <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">
                {session.divisi ? `Teknisi ${session.divisi}` : session.role}
              </p>
            </div>
          </div>

          {/* LOGOUT */}

          <form action={logoutAction}>
            <button
              type="submit"
              className="
                group flex w-full items-center gap-3
                rounded-xl
                border border-[#800020]/30
                bg-[#800020]/[0.045]
                px-3 py-2.5
                text-[#D86A87]
                transition-all duration-200
                hover:border-[#A50032]/50
                hover:bg-[#800020]/15
                hover:text-[#F09AAF]
                active:scale-[0.98]
              "
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#800020]/10 text-[#D05A78] transition-all group-hover:bg-[#800020]/20">
                <LogOut className="h-[15px] w-[15px]" />
              </span>

              <span className="text-[10px] font-bold">Keluar Sistem</span>
            </button>
          </form>

          {/* FOOTER */}

          <div className="mt-2.5 border-t border-white/[0.05] pt-2.5">
            <div className="flex items-center justify-between px-1">
              <div>
                <p className="text-[9px] font-black tracking-wide text-slate-500">
                  ANSELL
                  <span className="text-[#A50032]">APOR</span>
                </p>

                <p className="mt-0.5 text-[8px] text-slate-700">
                  Technician Work System
                </p>
              </div>

              <span className="rounded-md border border-white/[0.06] bg-white/[0.025] px-1.5 py-1 text-[7px] font-bold text-slate-600">
                v1.0.0
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* =========================================================
          MAIN CONTENT
      ========================================================== */}

      <div className="flex min-w-0 flex-1 flex-col md:ml-[270px]">
        {/* =====================================================
            TOP HEADER
        ====================================================== */}

        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl sm:px-7">
          {/* SEARCH */}

          <div className="flex w-full max-w-[420px] items-center">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                type="text"
                placeholder="Cari barang, project, atau keterangan..."
                className="
                  h-10 w-full
                  rounded-xl
                  border border-slate-200
                  bg-slate-50
                  pl-10 pr-4
                  text-[11px] font-medium
                  text-slate-800
                  placeholder:text-slate-400
                  outline-none
                  transition-all
                  focus:border-[#800020]/40
                  focus:bg-white
                  focus:ring-4
                  focus:ring-[#800020]/5
                "
              />

              <div className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-1 text-[8px] font-bold text-slate-400 sm:flex">
                Ctrl K
              </div>
            </div>
          </div>

          {/* RIGHT HEADER */}

          <div className="ml-4 flex shrink-0 items-center gap-3">
            {/* NOTIFICATION */}

            <button
              type="button"
              className="
                relative flex h-9 w-9
                items-center justify-center
                rounded-xl
                border border-slate-200
                bg-white
                text-slate-500
                shadow-sm
                transition-all
                hover:border-[#800020]/30
                hover:bg-[#800020]/5
                hover:text-[#800020]
              "
            >
              <Bell className="h-[16px] w-[16px]" />

              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#800020] text-[7px] font-black text-white">
                3
              </span>
            </button>

            {/* DIVIDER */}

            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            {/* USER */}

            <div className="flex items-center gap-2.5">
              <div className="hidden text-right sm:block">
                <p className="max-w-[150px] truncate text-[11px] font-bold text-slate-800">
                  {session.nama}
                </p>

                <p className="mt-0.5 text-[9px] font-medium text-slate-500">
                  {session.divisi ? `Teknisi ${session.divisi}` : session.role}
                </p>
              </div>

              <div className="relative">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A50032]/30 bg-gradient-to-br from-[#800020] to-[#500010] text-[11px] font-black uppercase text-white shadow-[0_5px_15px_rgba(128,0,32,0.18)]">
                  {session.nama?.charAt(0)?.toUpperCase() || "T"}
                </div>

                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" />
              </div>
            </div>
          </div>
        </header>

        {/* =====================================================
            PAGE CONTENT
        ====================================================== */}

        <main className="min-h-[calc(100vh-68px)] flex-1">{children}</main>
      </div>
    </div>
  );
}
