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
  LogOut,
  ChevronLeft,
  ChevronRight,
  Megaphone,
  BookOpen,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";

export default function SidebarTeknisi({ session }: { session: any }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isAnsellInfoOpen, setIsAnsellInfoOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (path: string) => pathname === path;

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex flex-col overflow-hidden border-r border-white/[0.06] bg-[#070B17] text-slate-300 shadow-[8px_0_35px_rgba(0,0,0,0.12)] transition-all duration-300 ${
        isCollapsed ? "w-[80px]" : "w-[270px]"
      }`}
    >
      {/* BRAND HEADER & TOGGLE */}
      <div className="relative flex h-[76px] shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#090E1C] px-4">
        <Link
          href="/dashboard"
          prefetch={true}
          className="flex min-w-0 items-center gap-3 overflow-hidden"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#A50032]/40 bg-[#52001B]">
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
            <div className="min-w-0">
              <h1 className="whitespace-nowrap text-[16px] font-black tracking-[-0.04em] text-white">
                ANSEL<span className="text-[#B00035]">LAPOR</span>
              </h1>
              <p className="text-[8px] font-bold uppercase tracking-[0.2em] text-slate-500">
                Technician Portal
              </p>
            </div>
          )}
        </Link>

        {/* TOMBOL TOGGLE DIPERBAIKI POSISINYA AGAR TIDAK MEPET/TERPOTONG */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-700 bg-[#070B17] text-slate-300 hover:bg-[#800020] hover:text-white transition-all shadow-md cursor-pointer"
          title={isCollapsed ? "Buka Sidebar" : "Tutup Sidebar"}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* NAVIGATION (DITAMBAHKAN PREFETCH AGAR INSTAN) */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <Link
          href="/dashboard"
          prefetch={true}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition ${isActive("/dashboard") ? "bg-[#800020] text-white" : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"}`}
        >
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Dashboard</span>}
        </Link>
        <Link
          href="/dashboard/input"
          prefetch={true}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition ${isActive("/dashboard/input") ? "bg-[#800020] text-white" : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"}`}
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Input Laporan</span>}
        </Link>
        <Link
          href="/dashboard/history"
          prefetch={true}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition ${isActive("/dashboard/history") ? "bg-[#800020] text-white" : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"}`}
        >
          <History className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>History Laporan</span>}
        </Link>
        <Link
          href="/dashboard/barang"
          prefetch={true}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition ${isActive("/dashboard/barang") ? "bg-[#800020] text-white" : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"}`}
        >
          <PackageMinus className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Barang Kurang</span>}
        </Link>
        <Link
          href="/dashboard/kendala"
          prefetch={true}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition ${isActive("/dashboard/kendala") ? "bg-[#800020] text-white" : "text-slate-300 hover:bg-[#800020]/10 hover:text-white"}`}
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {!isCollapsed && <span>Laporan Kendala</span>}
        </Link>

        {/* Ansell Info Dropdown */}
        <div className="pt-2">
          <button
            onClick={() => setIsAnsellInfoOpen(!isAnsellInfoOpen)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[12px] font-semibold text-slate-300 hover:bg-[#800020]/10 hover:text-white transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Megaphone className="h-4 w-4 text-[#C75A78] shrink-0" />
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
          {(isAnsellInfoOpen || isCollapsed) && (
            <div
              className={`mt-1 space-y-1 ${!isCollapsed ? "pl-4 border-l border-white/10 ml-4" : ""}`}
            >
              <Link
                href="/dashboard/info/pengumuman"
                prefetch={true}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition"
              >
                <Megaphone className="h-3.5 w-3.5 text-[#C75A78] shrink-0" />
                {!isCollapsed && <span>Pengumuman</span>}
              </Link>
              <Link
                href="/dashboard/info/sop"
                prefetch={true}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[11px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#C75A78] shrink-0" />
                {!isCollapsed && <span>Standar Kerja (SOP)</span>}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* USER & LOGOUT */}
      <div className="shrink-0 border-t border-white/[0.06] bg-[#090E1C] p-3">
        {!isCollapsed && (
          <div className="mb-2.5 flex items-center gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] p-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#52001B] text-[11px] font-black uppercase text-[#E995AB]">
              {session.nama?.charAt(0)?.toUpperCase() || "T"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-white">
                {session.nama}
              </p>
              <p className="text-[9px] text-slate-500">
                {session.divisi ? `Teknisi ${session.divisi}` : session.role}
              </p>
            </div>
          </div>
        )}
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-xl border border-[#800020]/30 bg-[#800020]/[0.045] px-3 py-2.5 text-[#D86A87] hover:bg-[#800020]/15 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCollapsed && (
              <span className="text-[10px] font-bold">Keluar Sistem</span>
            )}
          </button>
        </form>
      </div>
    </aside>
  );
}
