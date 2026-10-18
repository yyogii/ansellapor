"use client";

import { useState } from "react";
import {
  User,
  Lock,
  Save,
  ShieldCheck,
  AlertCircle,
  AtSign,
} from "lucide-react";

export default function AdminPengaturanPage() {
  const [formData, setFormData] = useState({
    username: "admin",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    if (
      formData.newPassword &&
      formData.newPassword !== formData.confirmPassword
    ) {
      setMessage({
        type: "error",
        text: "Password baru dan konfirmasi password tidak cocok!",
      });
      setLoading(false);
      return;
    }

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setMessage({
        type: "success",
        text: "Pengaturan akun berhasil diperbarui!",
      });
      setFormData((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));
    } catch (error) {
      setMessage({
        type: "error",
        text: "Terjadi kesalahan saat menyimpan perubahan.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12 font-sans">
      {/* ================= HEADER BANNER UTAMA MODERN ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25 flex items-center justify-between gap-4">
        <div className="relative z-10 space-y-1">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-rose-200 backdrop-blur-md border border-white/10 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Administrator Panel
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Pengaturan Akun Admin
          </h1>
          <p className="text-rose-100/80 text-xs md:text-sm font-medium leading-relaxed">
            Kelola informasi kredensial login, username, dan keamanan password
            administrator Anda.
          </p>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* NOTIFIKASI ALERT */}
      {message.text && (
        <div
          className={`flex items-center gap-3 p-4 rounded-2xl border text-xs font-medium shadow-xs ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {message.type === "success" ? (
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* KARTU UTAMA */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
        {/* HEADER KARTU */}
        <div className="p-7 md:p-8 border-b border-gray-100 bg-gray-50/50 flex items-center gap-4">
          <div className="p-3 bg-rose-50 rounded-2xl border border-rose-100/80 text-[#800020]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
              Kredensial & Keamanan
            </h2>
            <p className="text-xs text-gray-400 font-medium">
              Perbarui nama pengguna atau ganti password secara berkala untuk
              keamanan sistem.
            </p>
          </div>
        </div>

        {/* FORM SECTION */}
        <form onSubmit={handleSubmit} className="p-7 md:p-8 space-y-7">
          {/* USERNAME SECTION */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
              Username Admin <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                required
                placeholder="Masukkan username admin"
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
              />
              <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            </div>
            <p className="text-[11px] text-gray-400 mt-1.5 font-medium">
              Username ini digunakan untuk melakukan akses login ke panel admin.
            </p>
          </div>

          <hr className="border-gray-100" />

          {/* GANTI PASSWORD SECTION */}
          <div className="space-y-5">
            <div className="flex items-center gap-2 text-gray-900">
              <Lock className="h-4 w-4 text-[#800020]" />
              <h3 className="text-xs font-extrabold uppercase tracking-wider">
                Ubah Password
              </h3>
            </div>
            <p className="text-xs text-gray-400 font-medium leading-relaxed">
              Kosongkan bagian ini jika Anda tidak ingin mengubah password lama
              Anda.
            </p>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Password Saat Ini
              </label>
              <div className="relative">
                <input
                  type="password"
                  name="currentPassword"
                  value={formData.currentPassword}
                  onChange={handleChange}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Password Baru
                </label>
                <div className="relative">
                  <input
                    type="password"
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleChange}
                    placeholder="••••••••••••"
                    className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2">
                  Konfirmasi Password Baru
                </label>
                <div className="relative">
                  <input
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="••••••••••••"
                    className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                  />
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* TOMBOL AKSI */}
          <div className="pt-4 flex items-center justify-end border-t border-gray-100">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-[#800020] to-[#500010] hover:opacity-95 text-white text-xs font-bold px-7 py-3 rounded-2xl transition-all shadow-md hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {loading ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
