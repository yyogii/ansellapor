import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import SidebarTeknisi from "@/components/SidebarTeknisi";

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
      {/* SIDEBAR CLIENT COMPONENT */}
      <SidebarTeknisi session={session} />

      {/* MAIN WRAPPER AREA (MARGIN HANYA DI SINI) */}
      <div className="flex min-w-0 flex-1 flex-col transition-all duration-300 md:ml-[270px]">
        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 sm:px-7 pl-16 md:pl-7 backdrop-blur-xl">
          {/* BAR PENCARIAN */}
          <div className="flex w-full max-w-[420px] items-center">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari barang, project, atau keterangan..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-[11px] font-medium text-slate-800 placeholder:text-slate-400 outline-none transition-all focus:border-[#800020]/40 focus:bg-white focus:ring-4 focus:ring-[#800020]/5"
              />
            </div>
          </div>

          {/* PROFIL & NOTIFIKASI */}
          <div className="ml-4 flex shrink-0 items-center gap-3">
            <NotificationBell />
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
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

        {/* MAIN CONTENT CONTAINER (CENTERED AUTO) */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
