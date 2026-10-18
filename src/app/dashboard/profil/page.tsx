import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { logoutAction, updateProfile } from "./actions";
import {
  User,
  Shield,
  Building2,
  LogOut,
  CheckCircle2,
  Phone,
  MapPin,
  Briefcase,
  Sparkles,
  Edit3,
} from "lucide-react";

export default async function ProfilPage() {
  const session = await getSession();
  const sessionData = session as any;
  const userId = sessionData?.id || sessionData?.userId;

  let user: any = null;

  try {
    user = await db.user.findUnique({
      where: { id: userId },
    });
  } catch (err) {
    console.error("Gagal mengambil data profil:", err);
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16 px-4 sm:px-6">
      {/* HEADER UTAMA */}
      <div className="bg-gradient-to-r from-[#800020] via-[#990026] to-[#600018] p-6 sm:p-8 rounded-3xl shadow-xl text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="p-3.5 bg-white/10 backdrop-blur-md text-white rounded-2xl border border-white/15 shadow-inner">
            <User className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Profil Teknisi
            </h1>
            <p className="text-xs sm:text-sm text-red-100/80 mt-1">
              Informasi akun dan identitas Anda yang terdaftar di sistem
              LokerHub.
            </p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 px-5 py-3 rounded-2xl flex items-center gap-3 relative z-10">
          <Sparkles className="w-4 h-4 text-red-200" />
          <div className="text-xs text-red-100 font-semibold uppercase tracking-wider">
            {user?.role || sessionData?.role || "TEKNISI"}
          </div>
        </div>
      </div>

      {/* KARTU KONTEN UTAMA */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-8 transition-all hover:shadow-md">
        {/* Identitas Singkat (Tanpa Email Dummy) */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 border-b border-gray-100 pb-6">
          <div className="w-20 h-20 bg-gradient-to-br from-red-100 to-red-50 text-[#800020] rounded-3xl flex items-center justify-center font-black text-3xl shadow-inner border border-red-200/50">
            {user?.nama ? user.nama.charAt(0).toUpperCase() : "T"}
          </div>
          <div className="space-y-1.5 flex-1">
            <h2 className="text-xl font-extrabold text-gray-900 tracking-tight">
              {user?.nama || sessionData?.nama || "Teknisi Lapangan"}
            </h2>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-full text-[10px] font-bold shadow-sm">
                <CheckCircle2 className="w-3 h-3" /> Akun Aktif & Terverifikasi
              </span>
            </div>
          </div>
        </div>

        {/* FORM EDIT PROFIL */}
        <form action={updateProfile} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Nama Lengkap (Bisa Diedit) */}
            <div className="bg-gray-50/70 p-5 rounded-2xl border border-gray-200/60 space-y-1.5 transition hover:bg-gray-50">
              <label className="text-[11px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-2">
                <User className="w-4 h-4 text-[#800020]" /> Nama Lengkap
              </label>
              <input
                type="text"
                name="nama"
                defaultValue={user?.nama || ""}
                required
                className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
              />
            </div>

            {/* Divisi Pekerjaan (Fixed / Read-only) */}
            <div className="bg-gray-50/70 p-5 rounded-2xl border border-gray-200/60 space-y-1.5 transition hover:bg-gray-50">
              <span className="text-[11px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#800020]" /> Divisi
                Pekerjaan
              </span>
              <div className="pt-1">
                {user?.divisi ? (
                  <span className="bg-red-50 text-[#800020] px-3 py-1.5 rounded-xl border border-red-100 text-xs font-extrabold inline-block">
                    {user.divisi}
                  </span>
                ) : (
                  <span className="text-gray-400 italic text-xs">
                    Belum diatur
                  </span>
                )}
              </div>
            </div>

            {/* Jabatan (Fixed / Read-only oleh Admin) */}
            <div className="bg-gray-50/70 p-5 rounded-2xl border border-gray-200/60 space-y-1.5 transition hover:bg-gray-50">
              <span className="text-[11px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#800020]" /> Jabatan (Diatur
                Admin)
              </span>
              <div className="pt-1">
                <span className="text-sm font-extrabold text-gray-800">
                  {user?.jabatan || (
                    <span className="text-gray-400 italic font-normal text-xs">
                      Belum diatur
                    </span>
                  )}
                </span>
              </div>
            </div>

            {/* Nomor HP (Bisa Diedit) */}
            <div className="bg-gray-50/70 p-5 rounded-2xl border border-gray-200/60 space-y-1.5 transition hover:bg-gray-50">
              <label className="text-[11px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#800020]" /> Nomor Handphone /
                WhatsApp
              </label>
              <input
                type="text"
                name="noHp"
                defaultValue={user?.noHp || ""}
                placeholder="Contoh: 081234567890"
                className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition"
              />
            </div>
          </div>

          {/* Alamat Domisili (Bisa Diedit) */}
          <div className="bg-gray-50/70 p-5 rounded-2xl border border-gray-200/60 space-y-1.5 transition hover:bg-gray-50">
            <label className="text-[11px] uppercase tracking-wider text-gray-400 font-bold flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#800020]" /> Alamat Domisili
            </label>
            <textarea
              name="alamat"
              rows={2}
              defaultValue={user?.alamat || ""}
              placeholder="Masukkan alamat lengkap Anda..."
              className="w-full bg-white border border-gray-200 rounded-xl p-3.5 text-sm font-medium text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition resize-none"
            ></textarea>
          </div>

          {/* Tombol Simpan Perubahan */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-100">
            <div className="text-xs text-gray-400 italic">
              * Pastikan data nomor HP dan alamat sudah benar sebelum menyimpan.
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto bg-[#800020] hover:bg-[#6a001b] text-white px-8 py-3.5 rounded-2xl font-bold text-xs shadow-lg shadow-[#800020]/20 transition-all flex items-center justify-center gap-2 active:scale-95"
            >
              <Edit3 className="w-4 h-4" /> Simpan Perubahan Profil
            </button>
          </div>
        </form>

        {/* Tombol Logout di Bagian Bawah */}
        <div className="pt-6 border-t border-gray-100 flex justify-end">
          <form action={logoutAction} className="w-full sm:w-auto">
            <button
              type="submit"
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-[#800020] font-bold px-8 py-3.5 rounded-2xl text-xs transition-all border border-red-200 shadow-sm active:scale-95"
            >
              <LogOut className="w-4 h-4" /> Keluar dari Akun (Logout)
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
