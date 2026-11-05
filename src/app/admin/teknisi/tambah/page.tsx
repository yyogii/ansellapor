import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UserPlus,
  User,
  AtSign,
  Lock,
  Briefcase,
  Layers,
  Phone,
  MapPin,
} from "lucide-react";
import { Divisi } from "@prisma/client";
import bcrypt from "bcrypt"; // Pastikan package bcrypt sudah di-install (npm i bcrypt @types/bcrypt)
import SuccessToast from "@/components/SuccessToast";

export default function TambahTeknisiPage() {
  async function handleSubmit(formData: FormData) {
    "use server";

    const nama = formData.get("nama") as string;
    const username = formData.get("username") as string;
    const rawPassword = formData.get("password") as string;
    const noHp = formData.get("noHp") as string;
    const alamat = formData.get("alamat") as string;
    const jabatan = formData.get("jabatan") as string;
    const divisi = formData.get("divisi") as Divisi;

    // Hash password agar aman dan sesuai standar login sistem
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    try {
      await db.user.create({
        data: {
          nama,
          username,
          password: hashedPassword, // Menyimpan password yang sudah di-hash
          noHp: noHp || null,
          alamat: alamat || null,
          jabatan,
          divisi,
          role: "TEKNISI", // Pastikan role "TEKNISI" valid di skema database Anda
        },
      });
    } catch (error) {
      console.error("Gagal menyimpan teknisi:", error);
      throw error;
    }

    redirect(
      "/admin/teknisi?success=" +
        encodeURIComponent("Teknisi baru berhasil didaftarkan!"),
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      {/* ================= HEADER BANNER UTAMA MODERN (DONGKER / NAVY) ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25 flex items-center justify-between gap-4">
        <div className="relative z-10 flex items-center gap-5">
          <Link
            href="/admin/teknisi"
            className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 transition-all text-white backdrop-blur-md shadow-xs hover:scale-105 active:scale-95 shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 px-3.5 py-1 text-xs font-semibold text-blue-300 backdrop-blur-md border border-blue-400/30 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Management Teknisi
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Tambah Teknisi
            </h1>
            <p className="text-slate-300 text-xs md:text-sm font-medium leading-relaxed">
              Tambahkan data teknisi baru untuk bergabung dalam tim lapangan.
            </p>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-blue-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* FORM UTAMA */}
      <form action={handleSubmit} className="space-y-6">
        {/* SECTION 1: Informasi Akun */}
        <div className="bg-white p-7 md:p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-blue-700">
            <div className="p-2.5 bg-blue-50 rounded-2xl border border-blue-100/80 text-blue-700">
              <User className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Informasi Akun
              </h2>
              <p className="text-xs text-gray-400 font-medium">
                Data dasar yang digunakan untuk login dan identitas teknisi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Nama Lengkap <span className="text-blue-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="nama"
                  required
                  placeholder="Masukkan nama lengkap teknisi"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Username <span className="text-blue-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="username"
                  required
                  placeholder="Masukkan username"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5 font-medium">
                Username akan digunakan untuk login ke sistem.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Password <span className="text-blue-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="Masukkan password"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5 font-medium">
                Minimal 6 karakter.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Jabatan <span className="text-blue-600">*</span>
              </label>
              <div className="relative">
                <select
                  name="jabatan"
                  required
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 font-medium outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 appearance-none"
                >
                  <option value="" className="text-gray-400">
                    Pilih jabatan
                  </option>
                  <option value="Teknisi Masa Percobaan">
                    Teknisi Masa Percobaan
                  </option>
                  <option value="Teknisi">Teknisi</option>
                  <option value="Teknisi Muda">Teknisi Muda</option>
                  <option value="Teknisi Senior">Teknisi Senior</option>
                  <option value="Supervisor">Supervisor</option>
                </select>
                <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Divisi Utama <span className="text-blue-600">*</span>
              </label>
              <div className="relative">
                <select
                  name="divisi"
                  required
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 font-medium outline-none focus:bg-white focus:ring-2 focus:ring-blue-600 appearance-none"
                >
                  <option value="" className="text-gray-400">
                    Pilih divisi
                  </option>
                  <option value="CAGES">Cages</option>
                  <option value="VENTILASI">Ventilasi</option>
                  <option value="ELECTRICAL">Electrical</option>
                </select>
                <Layers className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Informasi Tambahan */}
        <div className="bg-white p-7 md:p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-blue-700">
            <div className="p-2.5 bg-blue-50 rounded-2xl border border-blue-100/80 text-blue-700">
              <Phone className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Informasi Tambahan
              </h2>
              <p className="text-xs text-gray-400 font-medium">
                Data pelengkap untuk kebutuhan administrasi dan komunikasi.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Nomor HP
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="noHp"
                  placeholder="Masukkan nomor HP aktif"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Alamat
              </label>
              <div className="relative">
                <textarea
                  name="alamat"
                  rows={3}
                  placeholder="Masukkan alamat lengkap teknisi"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-none transition-all resize-none placeholder:text-gray-400 font-medium"
                ></textarea>
                <MapPin className="absolute left-4 top-3.5 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* TOMBOL AKSI */}
        <div className="pt-2 flex items-center justify-end gap-3.5 bg-transparent">
          <Link
            href="/admin/teknisi"
            className="px-6 py-3 rounded-2xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-all bg-white shadow-xs"
          >
            Batal
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-700 hover:opacity-95 text-white text-xs font-bold px-7 py-3 rounded-2xl transition-all shadow-md hover:scale-[1.02] active:scale-[0.98]"
          >
            <UserPlus className="h-4 w-4" /> Simpan Teknisi
          </button>
        </div>
      </form>
    </div>
  );
}
