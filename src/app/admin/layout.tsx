"use client";

import { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import { logoutAction } from "@/app/actions/auth"; // <-- Impor logoutAction yang asli dari file auth actions

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Dummy session data (bisa diganti dengan data session asli Anda)
  const sessionData = {
    username: "Administrator",
    email: "admin@ansellapor.com",
  };

  return (
    <div className="min-h-screen bg-gray-100 flex text-gray-800">
      {/* ================= SIDEBAR COMPONENT ================= */}
      <AdminSidebar
        sessionData={sessionData}
        logoutAction={logoutAction} // <-- Masukkan server action logout yang asli di sini
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
      />

      {/* ================= MAIN CONTENT WRAPPER ================= */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${
          isCollapsed ? "ml-20" : "ml-68"
        }`}
      >
        {/* Top Navbar Header */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-200/80 flex items-center justify-between px-8 sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-gray-900 text-base tracking-tight">
              {!isCollapsed ? "Panel Administrator" : "Admin"}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold bg-rose-50 text-[#800020] px-3.5 py-1.5 rounded-2xl border border-rose-100 shadow-2xs flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Logged as Admin
            </span>
          </div>
        </header>

        {/* Page Content View */}
        <main className="flex-1 p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
