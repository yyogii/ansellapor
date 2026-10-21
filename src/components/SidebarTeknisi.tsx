"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileSpreadsheet,
  History,
  PackageMinus,
  AlertTriangle,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  BookOpen,
  FolderTree,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

export default function SidebarTeknisi({ session }: { session: any }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isAnsellInfoOpen, setIsAnsellInfoOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;
  const isAnsellInfoActive = pathname.startsWith("/dashboard/info");

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col overflow-hidden border-r border-white/[0.06] bg-[#070B17] text-slate-300 shadow-[8px_0_35px_rgba(0,0,0,0.12)] transition-all duration-300 ${
        isCollapsed ? "w-[80px]" : "w-[270px]"
      }`}
    >
      {/* BRAND HEADER & TOGGLE BUTTON */}
      <div className="relative flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#090E1C] px-4">
        <Link
          href="/dashboard"
          className="flex min-w-0 items-center gap-3 overflow-hidden"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A50032]/40 bg-[#52001B] shadow-[0_8px_20px_rgba(128,0,32,0.18)]">
            <div className="flex h-[32px] w-[32px] items-center justify-center overflow-hidden rounded-[10px] bg-[#070B17] border border-white/[0.06]">
              <img
                src="/logoansell.png"
                alt="ANSELLAPOR"
                className="h-full w-full object-contain p-1"
              />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090E1C] bg-emerald-400" />
          </div>

          {!isCollapsed && (
            <div className="min-w-0 transition-opacity duration-300">
              <h1 className="whitespace-nowrap text-[16px] font-black tracking-[-0.04em] text-white">
                ANSEL<span className="text-[#B00035]">LAPOR</span>
              </h1>
              <div className="mt-0.5 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B00035]" />
                <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-500">
                  Technician Portal
                </p>
              </div>
            </div>
          )}
        </Link>

        {/* TOGGLE COLLAPSE BUTTON */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-6 flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#090E1C] text-slate-300 hover:bg-[#800020] hover:text-white transition shadow-md z-50"
          title={isCollapsed ? "Buka Sidebar" : "Tutup Sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* NAVIGATION MENU */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        <nav className="px-3 py-5 space-y-1">
          {!isCollapsed && (
            <div className="mb-2 px-2">
              <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-600">
                Main Menu
              </span>
            </div>
          )}

          {/* DASHBOARD */}
          <Link
            href="/dashboard"
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
              isActive("/dashboard")
                ? "bg-[#800020] text-white shadow-lg shadow-[#800020]/30"
                : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
            }`}
            title={isCollapsed ? "Dashboard" : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${isActive("/dashboard") ? "bg-white/20 text-white" : "border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white"}`}
            >
              <LayoutDashboard className="h-[16px] w-[16px]" />
            </span>
            {!isCollapsed && <span>Dashboard</span>}
          </Link>

          {/* INPUT LAPORAN */}
          <Link
            href="/dashboard/input"
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
              isActive("/dashboard/input")
                ? "bg-[#800020] text-white shadow-lg shadow-[#800020]/30"
                : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
            }`}
            title={isCollapsed ? "Input Laporan" : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${isActive("/dashboard/input") ? "bg-white/20 text-white" : "border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white"}`}
            >
              <FileSpreadsheet className="h-[16px] w-[16px]" />
            </span>
            {!isCollapsed && <span>Input Laporan</span>}
          </Link>

          {/* HISTORY LAPORAN */}
          <Link
            href="/dashboard/history"
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
              isActive("/dashboard/history")
                ? "bg-[#800020] text-white shadow-lg shadow-[#800020]/30"
                : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
            }`}
            title={isCollapsed ? "History Laporan" : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${isActive("/dashboard/history") ? "bg-white/20 text-white" : "border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white"}`}
            >
              <History className="h-[16px] w-[16px]" />
            </span>
            {!isCollapsed && <span>History Laporan</span>}
          </Link>

          {/* BARANG KURANG */}
          <Link
            href="/dashboard/barang"
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
              isActive("/dashboard/barang")
                ? "bg-[#800020] text-white shadow-lg shadow-[#800020]/30"
                : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
            }`}
            title={isCollapsed ? "Barang Kurang" : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${isActive("/dashboard/barang") ? "bg-white/20 text-white" : "border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white"}`}
            >
              <PackageMinus className="h-[16px] w-[16px]" />
            </span>
            {!isCollapsed && <span>Barang Kurang</span>}
          </Link>

          {/* LAPORAN KENDALA */}
          <Link
            href="/dashboard/kendala"
            className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
              isActive("/dashboard/kendala")
                ? "bg-[#800020] text-white shadow-lg shadow-[#800020]/30"
                : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
            }`}
            title={isCollapsed ? "Laporan Kendala" : undefined}
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${isActive("/dashboard/kendala") ? "bg-white/20 text-white" : "border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white"}`}
            >
              <AlertTriangle className="h-[16px] w-[16px]" />
            </span>
            {!isCollapsed && <span>Laporan Kendala</span>}
          </Link>

          {/* ANSELL INFO (DROPDOWN MENU) */}
          <div className="pt-2">
            {!isCollapsed && (
              <div className="mb-2 px-2">
                <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-600">
                  Informasi
                </span>
              </div>
            )}

            <button
              onClick={() => setIsAnsellInfoOpen(!isAnsellInfoOpen)}
              className={`group relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
                isAnsellInfoActive
                  ? "bg-[#800020]/20 text-white border border-[#800020]/40"
                  : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
              }`}
              title={isCollapsed ? "Ansell Info" : undefined}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white transition-all">
                  <Megaphone className="h-[16px] w-[16px]" />
                </span>
                {!isCollapsed && <span>Ansell Info</span>}
              </div>
              {!isCollapsed && (
                <span
                  className={`text-[10px] transition-transform ${isAnsellInfoOpen ? "rotate-90" : ""}`}
                >
                  ▶
                </span>
              )}
            </button>

            {/* SUB-MENU ANSELL INFO */}
            {(isAnsellInfoOpen || isCollapsed) && (
              <div
                className={`mt-1 space-y-1 ${!isCollapsed ? "pl-4 border-l border-white/10 ml-4" : ""}`}
              >
                <Link
                  href="/dashboard/info/pengumuman"
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium transition ${
                    isActive("/dashboard/info/pengumuman")
                      ? "text-white font-bold bg-[#800020]/30"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                  title="Pengumuman"
                >
                  <Megaphone className="h-3.5 w-3.5 text-[#C75A78]" />
                  {!isCollapsed && <span>Pengumuman</span>}
                </Link>

                <Link
                  href="/dashboard/info/sop"
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium transition ${
                    isActive("/dashboard/info/sop")
                      ? "text-white font-bold bg-[#800020]/30"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                  title="Standar Kerja (SOP)"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#C75A78]" />
                  {!isCollapsed && <span>Standar Kerja (SOP)</span>}
                </Link>
              </div>
            )}
          </div>

          {/* PENGATURAN SECTION */}
          <div className="pt-4">
            {!isCollapsed && (
              <div className="mb-2 px-2">
                <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-600">
                  Pengaturan
                </span>
              </div>
            )}

            <Link
              href="/dashboard/profil"
              className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200 ${
                isActive("/dashboard/profil")
                  ? "bg-[#800020] text-white shadow-lg shadow-[#800020]/30"
                  : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"
              }`}
              title={isCollapsed ? "Profil Saya" : undefined}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${isActive("/dashboard/profil") ? "bg-white/20 text-white" : "border border-[#800020]/30 bg-[#800020]/10 text-[#C75A78] group-hover:bg-[#800020] group-hover:text-white"}`}
              >
                <User className="h-[16px] w-[16px]" />
              </span>
              {!isCollapsed && <span>Profil Saya</span>}
            </Link>
          </div>
        </nav>
      </div>

      {/* BOTTOM USER & LOGOUT AREA */}
      <div className="shrink-0 border-t border-white/[0.06] bg-[#090E1C] p-3">
        {!isCollapsed && (
          <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] p-2.5">
            <div className="relative shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#A50032]/40 bg-[#52001B] text-[11px] font-black uppercase text-[#E995AB] shadow-inner">
                {session.nama?.charAt(0)?.toUpperCase() || "T"}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090E1C] bg-emerald-400" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-white">
                {session.nama}
              </p>
              <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">
                {session.divisi ? `Teknisi ${session.divisi}` : session.role}
              </p>
            </div>
          </div>
        )}

        <form action={logoutAction}>
          <button
            type="submit"
            className="group flex w-full items-center justify-center sm:justify-start gap-3 rounded-xl border border-[#800020]/30 bg-[#800020]/[0.045] px-3 py-2.5 text-[#D86A87] transition-all duration-200 hover:border-[#A50032]/50 hover:bg-[#800020]/15 hover:text-[#F09AAF] active:scale-[0.98]"
            title={isCollapsed ? "Keluar Sistem" : undefined}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#800020]/10 text-[#D05A78]">
              <LogOut className="h-[15px] w-[15px]" />
            </span>
            {!isCollapsed && (
              <span className="text-[10px] font-bold">Keluar Sistem</span>
            )}
          </button>
        </form>
      </div>
    </aside>
  );
}
