"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Users,
  AlertTriangle,
  Boxes,
  LogOut,
  UserPlus,
  FolderPlus,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Settings,
  CheckSquare,
  Megaphone,
} from "lucide-react";
import { useState } from "react";

export default function AdminSidebar({
  sessionData,
  logoutAction,
  isCollapsed,
  setIsCollapsed,
}: {
  sessionData: any;
  logoutAction: any;
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}) {
  const [openTeknisiMenu, setOpenTeknisiMenu] = useState(false);
  const [openProjectMenu, setOpenProjectMenu] = useState(false);
  const [openAnsellInfoMenu, setOpenAnsellInfoMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false); // State khusus drawer mobile agar rapi

  const pathname = usePathname();

  /* =========================================================
     ACTIVE STATE
  ========================================================= */

  const isTeknisiActive =
    pathname?.startsWith("/admin/teknisi") ||
    pathname?.startsWith("/admin/master-pekerjaan");

  const isProjectActive =
    pathname?.startsWith("/admin/project") ||
    pathname?.startsWith("/admin/laporan");

  const isAnsellInfoActive = pathname?.startsWith("/admin/ansell-info");

  const isBarangActive = pathname?.startsWith("/admin/barang");

  const isSettingActive = pathname?.startsWith("/admin/pengaturan");

  /* =========================================================
     TOGGLE SIDEBAR (DESKTOP COLLAPSE)
  ========================================================= */

  const handleCollapse = () => {
    if (!isCollapsed) {
      setOpenTeknisiMenu(false);
      setOpenProjectMenu(false);
      setOpenAnsellInfoMenu(false);
    }
    setIsCollapsed(!isCollapsed);
  };

  /* =========================================================
     MENU ITEM CLASS (STYLING SELARAS TEKNISI)
  ========================================================= */

  const normalMenu =
    "group relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-xs font-bold transition-all duration-200";

  const activeMenu =
    "bg-gradient-to-r from-[#800020] to-[#500010] text-white shadow-md shadow-rose-950/20";

  const inactiveMenu = "text-rose-100/70 hover:bg-white/10 hover:text-white";

  return (
    <>
      {/* =========================================================
         MOBILE TOP NAVBAR & TOGGLE BUTTON (Selaras Teknisi View)
      ========================================================= */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 flex items-center justify-between bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] px-4 py-3 text-white border-b border-rose-950/20 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-white/10 rounded-xl border border-white/10 backdrop-blur-md">
            <FolderPlus className="h-4 w-4 text-rose-200" />
          </div>
          <div>
            <span className="font-extrabold text-sm tracking-tight text-white">
              ANSELL
            </span>
            <span className="font-extrabold text-sm tracking-tight text-rose-300">
              APOR
            </span>
            <span className="block text-[9px] text-rose-200/70 uppercase tracking-widest font-semibold">
              Admin Panel
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/10 transition-all active:scale-95 shadow-2xs"
          title="Buka Menu Navigasi"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* =========================================================
         MOBILE BACKDROP OVERLAY (Agar tidak ngehalangin saat ditutup)
      ========================================================= */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* =========================================================
         SIDEBAR CONTAINER (Responsive Drawer untuk Mobile & Collapsible untuk Desktop)
      ========================================================= */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex flex-col overflow-hidden
          bg-gradient-to-b from-[#400010] via-[#800020] to-[#200008]
          text-white
          shadow-2xl border-r border-rose-950/20
          transition-all duration-300 ease-in-out
          lg:translate-x-0
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"}
          ${isCollapsed ? "lg:w-[80px]" : "lg:w-[280px]"}
          w-[280px]
        `}
      >
        {/* =====================================================
            BRAND HEADER (DESKTOP)
        ===================================================== */}
        <div
          className={`
            hidden lg:flex h-20 shrink-0 items-center
            border-b border-white/10 px-6
            transition-all duration-300
            ${isCollapsed ? "justify-center px-3" : "justify-between"}
          `}
        >
          <Link
            href="/admin"
            className={`
              min-w-0 overflow-hidden transition-all duration-300
              ${isCollapsed ? "w-0 opacity-0 hidden" : "w-auto opacity-100"}
            `}
          >
            <div className="text-lg font-extrabold tracking-tight">
              <span className="text-white">ANSELL</span>
              <span className="text-rose-300">APOR</span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-rose-200/80">
                Administrator
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleCollapse}
            title={isCollapsed ? "Buka Sidebar" : "Tutup Sidebar"}
            className={`
              flex h-9 w-9 shrink-0 items-center justify-center
              rounded-xl border border-white/10 bg-white/10
              text-rose-100 shadow-2xs transition-all duration-200
              hover:bg-white/20 hover:text-white active:scale-95
              ${isCollapsed ? "mx-auto" : ""}
            `}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        {/* MOBILE HEADER CLOSE BAR */}
        <div className="lg:hidden flex items-center justify-between p-6 border-b border-white/10 bg-black/10">
          <div>
            <h2 className="text-sm font-extrabold text-white">
              Menu Utama Admin
            </h2>
            <p className="text-[11px] text-rose-200/80">
              Navigasi sistem Ansellapor
            </p>
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* =====================================================
            MAIN NAVIGATION LINKS
        ===================================================== */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-rose-950 scrollbar-track-transparent px-4 py-6">
          <nav className="space-y-2">
            {/* SECTION TITLE */}
            {!isCollapsed && (
              <div className="mb-2 px-3">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-300/70">
                  Navigasi Menu
                </span>
              </div>
            )}

            {/* 1. DASHBOARD */}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              title={isCollapsed ? "Dashboard" : undefined}
              className={`
                ${normalMenu}
                ${pathname === "/admin" ? activeMenu : inactiveMenu}
                ${isCollapsed ? "justify-center px-0" : ""}
              `}
            >
              <span
                className={`
                  flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border
                  transition-all duration-200
                  ${
                    pathname === "/admin"
                      ? "border-white/20 bg-white/20 text-white shadow-inner"
                      : "border-white/10 bg-white/5 text-rose-200 group-hover:bg-white/15 group-hover:text-white"
                  }
                `}
              >
                <LayoutDashboard className="h-4 w-4" />
              </span>
              <span
                className={`whitespace-nowrap ${isCollapsed ? "hidden" : "block"}`}
              >
                Dashboard
              </span>
            </Link>

            {/* 2. MANAJEMEN TEKNISI (WITH SUBMENU) */}
            <div>
              <button
                type="button"
                title={isCollapsed ? "Manajemen Teknisi" : undefined}
                onClick={() => {
                  if (isCollapsed) {
                    setIsCollapsed(false);
                    setOpenTeknisiMenu(true);
                    return;
                  }
                  setOpenTeknisiMenu(!openTeknisiMenu);
                }}
                className={`
                  ${normalMenu}
                  ${isTeknisiActive ? activeMenu : inactiveMenu}
                  ${isCollapsed ? "justify-center px-0" : ""}
                `}
              >
                <div
                  className={`flex min-w-0 items-center gap-3 ${isCollapsed ? "justify-center" : ""}`}
                >
                  <span
                    className={`
                      flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border
                      transition-all duration-200
                      ${
                        isTeknisiActive
                          ? "border-white/20 bg-white/20 text-white shadow-inner"
                          : "border-white/10 bg-white/5 text-rose-200 group-hover:bg-white/15 group-hover:text-white"
                      }
                    `}
                  >
                    <Users className="h-4 w-4" />
                  </span>
                  <span
                    className={`whitespace-nowrap ${isCollapsed ? "hidden" : "block"}`}
                  >
                    Manajemen Teknisi
                  </span>
                </div>

                {!isCollapsed &&
                  (openTeknisiMenu ? (
                    <ChevronDown className="ml-auto h-4 w-4 text-rose-200" />
                  ) : (
                    <ChevronRight className="ml-auto h-4 w-4 text-rose-200/70 group-hover:text-white" />
                  ))}
              </button>

              {/* SUBMENU TEKNISI */}
              {!isCollapsed && openTeknisiMenu && (
                <div className="relative ml-4 mt-2 space-y-1 border-l-2 border-white/20 pl-3">
                  <Link
                    href="/admin/teknisi"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname === "/admin/teknisi"
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5 text-rose-200" />
                    <span>Daftar Teknisi</span>
                  </Link>

                  <Link
                    href="/admin/teknisi/tambah"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname === "/admin/teknisi/tambah"
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <UserPlus className="h-3.5 w-3.5 text-rose-200" />
                    <span>Tambah Teknisi</span>
                  </Link>

                  <Link
                    href="/admin/master-pekerjaan"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname?.startsWith("/admin/master-pekerjaan")
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-rose-200" />
                    <span>Master Pekerjaan</span>
                  </Link>
                </div>
              )}
            </div>

            {/* 3. MANAJEMEN PROJECT (WITH SUBMENU) */}
            <div>
              <button
                type="button"
                title={isCollapsed ? "Manajemen Project" : undefined}
                onClick={() => {
                  if (isCollapsed) {
                    setIsCollapsed(false);
                    setOpenProjectMenu(true);
                    return;
                  }
                  setOpenProjectMenu(!openProjectMenu);
                }}
                className={`
                  ${normalMenu}
                  ${isProjectActive ? activeMenu : inactiveMenu}
                  ${isCollapsed ? "justify-center px-0" : ""}
                `}
              >
                <div
                  className={`flex min-w-0 items-center gap-3 ${isCollapsed ? "justify-center" : ""}`}
                >
                  <span
                    className={`
                      flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border
                      transition-all duration-200
                      ${
                        isProjectActive
                          ? "border-white/20 bg-white/20 text-white shadow-inner"
                          : "border-white/10 bg-white/5 text-rose-200 group-hover:bg-white/15 group-hover:text-white"
                      }
                    `}
                  >
                    <Building2 className="h-4 w-4" />
                  </span>
                  <span
                    className={`whitespace-nowrap ${isCollapsed ? "hidden" : "block"}`}
                  >
                    Manajemen Project
                  </span>
                </div>

                {!isCollapsed &&
                  (openProjectMenu ? (
                    <ChevronDown className="ml-auto h-4 w-4 text-rose-200" />
                  ) : (
                    <ChevronRight className="ml-auto h-4 w-4 text-rose-200/70 group-hover:text-white" />
                  ))}
              </button>

              {/* SUBMENU PROJECT */}
              {!isCollapsed && openProjectMenu && (
                <div className="relative ml-4 mt-2 space-y-1 border-l-2 border-white/20 pl-3">
                  <Link
                    href="/admin/project"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname === "/admin/project"
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Building2 className="h-3.5 w-3.5 text-rose-200" />
                    <span>Daftar Project</span>
                  </Link>

                  <Link
                    href="/admin/project/tambah"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname === "/admin/project/tambah"
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <FolderPlus className="h-3.5 w-3.5 text-rose-200" />
                    <span>Tambah Project</span>
                  </Link>

                  <Link
                    href="/admin/laporan"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname === "/admin/laporan"
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-200" />
                    <span>Laporan Kendala</span>
                  </Link>
                </div>
              )}
            </div>

            {/* =====================================================
                4. ANSELL INFO (MENU TAMBAHAN PENGUMUMAN & SOP CRUD)
            ===================================================== */}
            <div>
              <button
                type="button"
                title={isCollapsed ? "Ansell Info" : undefined}
                onClick={() => {
                  if (isCollapsed) {
                    setIsCollapsed(false);
                    setOpenAnsellInfoMenu(true);
                    return;
                  }
                  setOpenAnsellInfoMenu(!openAnsellInfoMenu);
                }}
                className={`
                  ${normalMenu}
                  ${isAnsellInfoActive ? activeMenu : inactiveMenu}
                  ${isCollapsed ? "justify-center px-0" : ""}
                `}
              >
                <div
                  className={`flex min-w-0 items-center gap-3 ${isCollapsed ? "justify-center" : ""}`}
                >
                  <span
                    className={`
                      flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border
                      transition-all duration-200
                      ${
                        isAnsellInfoActive
                          ? "border-white/20 bg-white/20 text-white shadow-inner"
                          : "border-white/10 bg-white/5 text-rose-200 group-hover:bg-white/15 group-hover:text-white"
                      }
                    `}
                  >
                    <Megaphone className="h-4 w-4" />
                  </span>
                  <span
                    className={`whitespace-nowrap ${isCollapsed ? "hidden" : "block"}`}
                  >
                    Ansell Info
                  </span>
                </div>

                {!isCollapsed &&
                  (openAnsellInfoMenu ? (
                    <ChevronDown className="ml-auto h-4 w-4 text-rose-200" />
                  ) : (
                    <ChevronRight className="ml-auto h-4 w-4 text-rose-200/70 group-hover:text-white" />
                  ))}
              </button>

              {/* SUBMENU ANSELL INFO (PENGUMUMAN & SOP) */}
              {!isCollapsed && openAnsellInfoMenu && (
                <div className="relative ml-4 mt-2 space-y-1 border-l-2 border-white/20 pl-3">
                  <Link
                    href="/admin/ansell-info/pengumuman"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname?.includes("/admin/ansell-info/pengumuman")
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Megaphone className="h-3.5 w-3.5 text-rose-200" />
                    <span>Pengumuman & Mention</span>
                  </Link>

                  <Link
                    href="/admin/ansell-info/sop"
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                      pathname?.includes("/admin/ansell-info/sop")
                        ? "bg-white/20 text-white font-bold"
                        : "text-rose-100/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-rose-200" />
                    <span>Kelola SOP & K3</span>
                  </Link>
                </div>
              )}
            </div>

            {/* 5. BARANG KURANG */}
            <Link
              href="/admin/barang"
              onClick={() => setMobileOpen(false)}
              title={isCollapsed ? "Barang Kurang" : undefined}
              className={`
                ${normalMenu}
                ${isBarangActive ? activeMenu : inactiveMenu}
                ${isCollapsed ? "justify-center px-0" : ""}
              `}
            >
              <span
                className={`
                  flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border
                  transition-all duration-200
                  ${
                    isBarangActive
                      ? "border-white/20 bg-white/20 text-white shadow-inner"
                      : "border-white/10 bg-white/5 text-rose-200 group-hover:bg-white/15 group-hover:text-white"
                  }
                `}
              >
                <Boxes className="h-4 w-4" />
              </span>
              <span
                className={`whitespace-nowrap ${isCollapsed ? "hidden" : "block"}`}
              >
                Barang Kurang
              </span>
            </Link>

            {/* 6. PENGATURAN */}
            <Link
              href="/admin/pengaturan"
              onClick={() => setMobileOpen(false)}
              title={isCollapsed ? "Pengaturan" : undefined}
              className={`
                ${normalMenu}
                ${isSettingActive ? activeMenu : inactiveMenu}
                ${isCollapsed ? "justify-center px-0" : ""}
              `}
            >
              <span
                className={`
                  flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border
                  transition-all duration-200
                  ${
                    isSettingActive
                      ? "border-white/20 bg-white/20 text-white shadow-inner"
                      : "border-white/10 bg-white/5 text-rose-200 group-hover:bg-white/15 group-hover:text-white"
                  }
                `}
              >
                <Settings className="h-4 w-4" />
              </span>
              <span
                className={`whitespace-nowrap ${isCollapsed ? "hidden" : "block"}`}
              >
                Pengaturan
              </span>
            </Link>
          </nav>
        </div>

        {/* =====================================================
            BOTTOM PROFILE & LOGOUT SYSTEM
        ===================================================== */}
        <div className="shrink-0 border-t border-white/10 bg-black/20 p-4">
          <div
            className={`
              mb-3 flex items-center rounded-2xl border border-white/10 bg-white/5 p-3 shadow-2xs
              ${isCollapsed ? "justify-center p-2" : "gap-3"}
            `}
          >
            <div className="relative shrink-0">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#600018] font-black text-rose-200 text-xs shadow-inner">
                AD
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#400010] bg-emerald-400" />
            </div>

            {!isCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-white">
                  Administrator
                </p>
                <p className="truncate text-[10px] text-rose-200/70 font-medium">
                  {sessionData?.username ||
                    sessionData?.email ||
                    "admin@ansellapor.com"}
                </p>
              </div>
            )}
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              title={isCollapsed ? "Logout Sistem" : undefined}
              className={`
                group flex w-full items-center rounded-2xl border border-rose-950/40
                bg-rose-950/20 text-rose-200 transition-all duration-200
                hover:bg-rose-900/40 hover:text-white active:scale-[0.98]
                ${isCollapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-3"}
              `}
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-white/10 text-rose-200 transition group-hover:bg-white/20">
                <LogOut className="h-4 w-4" />
              </span>
              {!isCollapsed && (
                <span className="text-xs font-bold">Logout Sistem</span>
              )}
            </button>
          </form>

          {!isCollapsed && (
            <div className="mt-3 border-t border-white/10 pt-2.5 flex items-center justify-between px-1">
              <span className="text-[9px] font-extrabold tracking-wider text-rose-200/60">
                ANSELL<span className="text-rose-300">APOR</span>
              </span>
              <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold text-rose-200/70">
                v1.0.0
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
