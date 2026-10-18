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
  Settings,
  CheckSquare,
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

  const isBarangActive = pathname?.startsWith("/admin/barang");

  const isSettingActive = pathname?.startsWith("/admin/pengaturan");

  /* =========================================================
     TOGGLE SIDEBAR
  ========================================================= */

  const handleCollapse = () => {
    if (!isCollapsed) {
      setOpenTeknisiMenu(false);
      setOpenProjectMenu(false);
    }

    setIsCollapsed(!isCollapsed);
  };

  /* =========================================================
     MENU ITEM CLASS
  ========================================================= */

  const normalMenu =
    "group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all duration-200";

  const activeMenu =
    "bg-[#68001F] text-white shadow-[0_8px_20px_rgba(104,0,31,0.22)]";

  const inactiveMenu = "text-slate-400 hover:bg-white/[0.045] hover:text-white";

  return (
    <aside
      className={`
        fixed inset-y-0 left-0 z-40
        flex flex-col
        overflow-hidden
        border-r border-white/[0.07]
        bg-[#070B17]
        text-slate-300
        shadow-[8px_0_35px_rgba(0,0,0,0.12)]
        transition-all duration-300 ease-in-out
        ${isCollapsed ? "w-[76px]" : "w-[270px]"}
      `}
    >
      {/* =====================================================
          BRAND HEADER
      ===================================================== */}

      <div
        className={`
          flex h-[76px] shrink-0 items-center
          border-b border-white/[0.06]
          bg-[#090E1C]
          transition-all duration-300
          ${isCollapsed ? "justify-center px-3" : "justify-between px-5"}
        `}
      >
        {/* LOGO */}

        <Link
          href="/admin"
          className={`
            min-w-0 overflow-hidden
            transition-all duration-300
            ${isCollapsed ? "w-0 opacity-0" : "w-auto opacity-100"}
          `}
        >
          <div className="whitespace-nowrap text-[17px] font-black tracking-[-0.045em]">
            <span className="text-white">ANSELL</span>
            <span className="text-[#B00035]">APOR</span>
          </div>

          <div className="mt-1 flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#A50032]" />

            <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-500">
              Administrator
            </span>
          </div>
        </Link>

        {/* COLLAPSE BUTTON */}

        <button
          type="button"
          onClick={handleCollapse}
          title={isCollapsed ? "Buka Sidebar" : "Tutup Sidebar"}
          className={`
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-xl
            border border-white/[0.08]
            bg-white/[0.035]
            text-slate-400
            shadow-sm
            transition-all duration-200
            hover:border-[#A50032]/40
            hover:bg-[#800020]/15
            hover:text-white
            active:scale-95
            ${isCollapsed ? "mx-auto" : ""}
          `}
        >
          <Menu className="h-[17px] w-[17px]" />
        </button>
      </div>

      {/* =====================================================
          MAIN NAVIGATION
      ===================================================== */}

      <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        <nav className="px-3 py-5">
          {/* SECTION TITLE */}

          <div
            className={`
              mb-3 px-2
              transition-all duration-200
              ${isCollapsed ? "text-center opacity-0" : "opacity-100"}
            `}
          >
            <span className="text-[8px] font-bold uppercase tracking-[0.22em] text-slate-600">
              Main Menu
            </span>
          </div>

          <div className="space-y-1.5">
            {/* =================================================
                DASHBOARD
            ================================================= */}

            <Link
              href="/admin"
              title={isCollapsed ? "Dashboard" : undefined}
              className={`
                ${normalMenu}
                ${pathname === "/admin" ? activeMenu : inactiveMenu}
                ${isCollapsed ? "justify-center px-0" : ""}
              `}
            >
              {pathname === "/admin" && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#D00043]" />
              )}

              <span
                className={`
                  flex h-8 w-8 shrink-0 items-center justify-center
                  rounded-lg
                  border
                  transition-all duration-200
                  ${
                    pathname === "/admin"
                      ? "border-[#A50032]/50 bg-[#800020] text-white"
                      : "border-white/[0.04] bg-white/[0.025] text-slate-500 group-hover:border-white/[0.08] group-hover:bg-white/[0.05] group-hover:text-slate-200"
                  }
                `}
              >
                <LayoutDashboard className="h-[16px] w-[16px]" />
              </span>

              <span
                className={`
                  whitespace-nowrap
                  transition-all duration-200
                  ${isCollapsed ? "hidden" : "block"}
                `}
              >
                Dashboard
              </span>
            </Link>

            {/* =================================================
                MANAJEMEN TEKNISI
            ================================================= */}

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
                {isTeknisiActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#D00043]" />
                )}

                <div
                  className={`
                    flex min-w-0 items-center gap-3
                    ${isCollapsed ? "justify-center" : ""}
                  `}
                >
                  <span
                    className={`
                      flex h-8 w-8 shrink-0
                      items-center justify-center
                      rounded-lg border
                      ${
                        isTeknisiActive
                          ? "border-[#A50032]/50 bg-[#800020] text-white"
                          : "border-white/[0.04] bg-white/[0.025] text-slate-500 group-hover:bg-white/[0.05] group-hover:text-slate-200"
                      }
                    `}
                  >
                    <Users className="h-[16px] w-[16px]" />
                  </span>

                  <span
                    className={`
                      whitespace-nowrap
                      ${isCollapsed ? "hidden" : "block"}
                    `}
                  >
                    Manajemen Teknisi
                  </span>
                </div>

                {!isCollapsed &&
                  (openTeknisiMenu ? (
                    <ChevronDown
                      className={`
                        ml-auto h-3.5 w-3.5
                        ${isTeknisiActive ? "text-[#E27A97]" : "text-slate-600"}
                      `}
                    />
                  ) : (
                    <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-600 group-hover:text-slate-300" />
                  ))}
              </button>

              {/* SUBMENU */}

              {!isCollapsed && openTeknisiMenu && (
                <div className="relative ml-4 mt-1.5 border-l border-white/[0.07] pl-3">
                  {/* DAFTAR TEKNISI */}

                  <Link
                    href="/admin/teknisi"
                    className={`
                        group/sub relative
                        flex items-center gap-2.5
                        rounded-lg px-3 py-2.5
                        text-[11px] font-medium
                        transition-all
                        ${
                          pathname === "/admin/teknisi"
                            ? "bg-[#800020]/20 text-[#F1A1B8]"
                            : "text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"
                        }
                      `}
                  >
                    {pathname === "/admin/teknisi" && (
                      <span className="absolute -left-[17px] h-1.5 w-1.5 rounded-full bg-[#C4003D] ring-[3px] ring-[#070B17]" />
                    )}

                    <Users className="h-3.5 w-3.5 shrink-0 text-[#A50032]" />

                    <span>Daftar Teknisi</span>
                  </Link>

                  {/* TAMBAH TEKNISI */}

                  <Link
                    href="/admin/teknisi/tambah"
                    className={`
                        group/sub relative
                        flex items-center gap-2.5
                        rounded-lg px-3 py-2.5
                        text-[11px] font-medium
                        transition-all
                        ${
                          pathname === "/admin/teknisi/tambah"
                            ? "bg-[#800020]/20 text-[#F1A1B8]"
                            : "text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"
                        }
                      `}
                  >
                    {pathname === "/admin/teknisi/tambah" && (
                      <span className="absolute -left-[17px] h-1.5 w-1.5 rounded-full bg-[#C4003D] ring-[3px] ring-[#070B17]" />
                    )}

                    <UserPlus className="h-3.5 w-3.5 shrink-0 text-[#A50032]" />

                    <span>Tambah Teknisi</span>
                  </Link>

                  {/* TAMBAH PEKERJAAN */}

                  <Link
                    href="/admin/master-pekerjaan"
                    className={`
                        group/sub relative
                        flex items-center gap-2.5
                        rounded-lg px-3 py-2.5
                        text-[11px] font-medium
                        transition-all
                        ${
                          pathname?.startsWith("/admin/master-pekerjaan")
                            ? "bg-[#800020]/20 text-[#F1A1B8]"
                            : "text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"
                        }
                      `}
                  >
                    {pathname?.startsWith("/admin/master-pekerjaan") && (
                      <span className="absolute -left-[17px] h-1.5 w-1.5 rounded-full bg-[#C4003D] ring-[3px] ring-[#070B17]" />
                    )}

                    <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#A50032]" />

                    <span>Tambah Pekerjaan</span>
                  </Link>
                </div>
              )}
            </div>

            {/* =================================================
                MANAJEMEN PROJECT
            ================================================= */}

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
                {isProjectActive && (
                  <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#D00043]" />
                )}

                <div
                  className={`
                    flex min-w-0 items-center gap-3
                    ${isCollapsed ? "justify-center" : ""}
                  `}
                >
                  <span
                    className={`
                      flex h-8 w-8 shrink-0
                      items-center justify-center
                      rounded-lg border
                      ${
                        isProjectActive
                          ? "border-[#A50032]/50 bg-[#800020] text-white"
                          : "border-white/[0.04] bg-white/[0.025] text-slate-500 group-hover:bg-white/[0.05] group-hover:text-slate-200"
                      }
                    `}
                  >
                    <Building2 className="h-[16px] w-[16px]" />
                  </span>

                  <span
                    className={`
                      whitespace-nowrap
                      ${isCollapsed ? "hidden" : "block"}
                    `}
                  >
                    Manajemen Project
                  </span>
                </div>

                {!isCollapsed &&
                  (openProjectMenu ? (
                    <ChevronDown
                      className={`
                        ml-auto h-3.5 w-3.5
                        ${isProjectActive ? "text-[#E27A97]" : "text-slate-600"}
                      `}
                    />
                  ) : (
                    <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-600 group-hover:text-slate-300" />
                  ))}
              </button>

              {/* SUBMENU */}

              {!isCollapsed && openProjectMenu && (
                <div className="relative ml-4 mt-1.5 border-l border-white/[0.07] pl-3">
                  {/* DAFTAR PROJECT */}

                  <Link
                    href="/admin/project"
                    className={`
                        relative flex items-center gap-2.5
                        rounded-lg px-3 py-2.5
                        text-[11px] font-medium
                        transition-all
                        ${
                          pathname === "/admin/project"
                            ? "bg-[#800020]/20 text-[#F1A1B8]"
                            : "text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"
                        }
                      `}
                  >
                    {pathname === "/admin/project" && (
                      <span className="absolute -left-[17px] h-1.5 w-1.5 rounded-full bg-[#C4003D] ring-[3px] ring-[#070B17]" />
                    )}

                    <Building2 className="h-3.5 w-3.5 shrink-0 text-[#A50032]" />

                    <span>Daftar Project</span>
                  </Link>

                  {/* TAMBAH PROJECT */}

                  <Link
                    href="/admin/project/tambah"
                    className={`
                        relative flex items-center gap-2.5
                        rounded-lg px-3 py-2.5
                        text-[11px] font-medium
                        transition-all
                        ${
                          pathname === "/admin/project/tambah"
                            ? "bg-[#800020]/20 text-[#F1A1B8]"
                            : "text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"
                        }
                      `}
                  >
                    {pathname === "/admin/project/tambah" && (
                      <span className="absolute -left-[17px] h-1.5 w-1.5 rounded-full bg-[#C4003D] ring-[3px] ring-[#070B17]" />
                    )}

                    <FolderPlus className="h-3.5 w-3.5 shrink-0 text-[#A50032]" />

                    <span>Tambah Project</span>
                  </Link>

                  {/* LAPORAN KENDALA */}

                  <Link
                    href="/admin/laporan"
                    className={`
                        relative flex items-center gap-2.5
                        rounded-lg px-3 py-2.5
                        text-[11px] font-medium
                        transition-all
                        ${
                          pathname === "/admin/laporan"
                            ? "bg-[#800020]/20 text-[#F1A1B8]"
                            : "text-slate-500 hover:bg-white/[0.035] hover:text-slate-200"
                        }
                      `}
                  >
                    {pathname === "/admin/laporan" && (
                      <span className="absolute -left-[17px] h-1.5 w-1.5 rounded-full bg-[#C4003D] ring-[3px] ring-[#070B17]" />
                    )}

                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#A50032]" />

                    <span>Laporan Kendala</span>
                  </Link>
                </div>
              )}
            </div>

            {/* =================================================
                BARANG KURANG
            ================================================= */}

            <Link
              href="/admin/barang"
              title={isCollapsed ? "Barang Kurang" : undefined}
              className={`
                ${normalMenu}
                ${isBarangActive ? activeMenu : inactiveMenu}
                ${isCollapsed ? "justify-center px-0" : ""}
              `}
            >
              {isBarangActive && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#D00043]" />
              )}

              <span
                className={`
                  flex h-8 w-8 shrink-0
                  items-center justify-center
                  rounded-lg border
                  ${
                    isBarangActive
                      ? "border-[#A50032]/50 bg-[#800020] text-white"
                      : "border-white/[0.04] bg-white/[0.025] text-slate-500 group-hover:bg-white/[0.05] group-hover:text-slate-200"
                  }
                `}
              >
                <Boxes className="h-[16px] w-[16px]" />
              </span>

              <span
                className={`
                  whitespace-nowrap
                  ${isCollapsed ? "hidden" : "block"}
                `}
              >
                Barang Kurang
              </span>
            </Link>

            {/* =================================================
                PENGATURAN
            ================================================= */}

            <Link
              href="/admin/pengaturan"
              title={isCollapsed ? "Pengaturan" : undefined}
              className={`
                ${normalMenu}
                ${isSettingActive ? activeMenu : inactiveMenu}
                ${isCollapsed ? "justify-center px-0" : ""}
              `}
            >
              {isSettingActive && (
                <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-[#D00043]" />
              )}

              <span
                className={`
                  flex h-8 w-8 shrink-0
                  items-center justify-center
                  rounded-lg border
                  ${
                    isSettingActive
                      ? "border-[#A50032]/50 bg-[#800020] text-white"
                      : "border-white/[0.04] bg-white/[0.025] text-slate-500 group-hover:bg-white/[0.05] group-hover:text-slate-200"
                  }
                `}
              >
                <Settings className="h-[16px] w-[16px]" />
              </span>

              <span
                className={`
                  whitespace-nowrap
                  ${isCollapsed ? "hidden" : "block"}
                `}
              >
                Pengaturan
              </span>
            </Link>
          </div>
        </nav>
      </div>

      {/* =====================================================
          BOTTOM PROFILE
      ===================================================== */}

      <div
        className={`
          shrink-0
          border-t border-white/[0.06]
          bg-[#090E1C]
          transition-all duration-300
          ${isCollapsed ? "p-2.5" : "p-3"}
        `}
      >
        {/* PROFILE */}

        <div
          className={`
            mb-2.5 flex items-center
            rounded-xl
            border border-white/[0.05]
            bg-white/[0.025]
            transition-all duration-300
            ${isCollapsed ? "justify-center p-2" : "gap-3 p-2.5"}
          `}
        >
          {/* AVATAR */}

          <div className="relative shrink-0">
            <div
              className={`
                flex items-center justify-center
                rounded-xl
                border border-[#A50032]/40
                bg-[#52001B]
                font-black text-[#E995AB]
                shadow-inner
                ${isCollapsed ? "h-9 w-9 text-[10px]" : "h-9 w-9 text-[10px]"}
              `}
            >
              AD
            </div>

            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090E1C] bg-emerald-400" />
          </div>

          {/* USER INFO */}

          {!isCollapsed && (
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-white">
                Administrator
              </p>

              <p className="mt-0.5 truncate text-[9px] font-medium text-slate-500">
                {sessionData?.username || sessionData?.email || "admin"}
              </p>
            </div>
          )}
        </div>

        {/* LOGOUT */}

        <form action={logoutAction}>
          <button
            type="submit"
            title={isCollapsed ? "Logout Sistem" : undefined}
            className={`
              group flex w-full
              items-center
              rounded-xl
              border border-[#800020]/30
              bg-[#800020]/[0.045]
              text-[#D86A87]
              transition-all duration-200
              hover:border-[#A50032]/50
              hover:bg-[#800020]/15
              hover:text-[#F09AAF]
              active:scale-[0.98]
              ${
                isCollapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3 py-2.5"
              }
            `}
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#800020]/10 text-[#D05A78] transition group-hover:bg-[#800020]/20">
              <LogOut className="h-[15px] w-[15px]" />
            </span>

            {!isCollapsed && (
              <span className="text-[10px] font-bold">Logout Sistem</span>
            )}
          </button>
        </form>

        {/* FOOTER */}

        {!isCollapsed && (
          <div className="mt-2.5 border-t border-white/[0.05] pt-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="min-w-0">
                <p className="text-[9px] font-black tracking-wide text-slate-500">
                  ANSELL
                  <span className="text-[#A50032]">APOR</span>
                </p>

                <p className="mt-0.5 text-[8px] text-slate-700">
                  Work Report System
                </p>
              </div>

              <span className="rounded-md border border-white/[0.06] bg-white/[0.025] px-1.5 py-1 text-[7px] font-bold text-slate-600">
                v1.0.0
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
