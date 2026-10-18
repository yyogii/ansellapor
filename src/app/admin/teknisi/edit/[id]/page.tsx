import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UserCheck,
  User,
  AtSign,
  Lock,
  Briefcase,
  Layers,
  Phone,
  MapPin,
} from "lucide-react";
import { Divisi } from "@prisma/client";

interface EditTeknisiPageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditTeknisiPage({
  params,
}: EditTeknisiPageProps) {
  const resolvedParams = await params;
  const teknisiId = resolvedParams.id;

  const teknisi = await db.user.findUnique({
    where: { id: teknisiId },
  });

  if (!teknisi || teknisi.role !== "TEKNISI") {
    redirect("/admin/teknisi");
  }

  async function handleUpdate(formData: FormData) {
    "use server";
    const nama = formData.get("nama") as string;
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;
    const noHp = formData.get("noHp") as string;
    const alamat = formData.get("alamat") as string;
    const jabatan = formData.get("jabatan") as string;
    const divisi = formData.get("divisi") as Divisi;

    const updateData: any = {
      nama,
      username,
      noHp,
      alamat,
      jabatan,
      divisi,
    };

    if (password && password.trim() !== "") {
      updateData.password = password;
    }

    await db.user.update({
      where: { id: teknisiId },
      data: updateData,
    });

    redirect("/admin/teknisi");
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12 font-sans">
      {/* ================= HEADER BANNER UTAMA MODERN ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25 flex items-center justify-between gap-4">
        <div className="relative z-10 flex items-center gap-5">
          <Link
            href="/admin/teknisi"
            className="p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 transition-all text-white backdrop-blur-md shadow-2xs hover:scale-105 active:scale-95 shrink-0"
            title="Kembali"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-rose-200 backdrop-blur-md border border-white/10 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Management Teknisi
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Edit Profil Teknisi
            </h1>
            <p className="text-rose-100/80 text-xs md:text-sm font-medium leading-relaxed">
              Perbarui informasi data diri, jabatan, dan divisi teknisi di dalam
              sistem.
            </p>
          </div>
        </div>
        <div className="absolute -right-12 -bottom-12 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl pointer-events-none"></div>
      </div>

      {/* FORM UTAMA */}
      <form action={handleUpdate} className="space-y-6">
        {/* SECTION 1: INFORMASI AKUN */}
        <div className="bg-white p-7 md:p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
            <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100/80 text-[#800020]">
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
                Nama Lengkap <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="nama"
                  defaultValue={teknisi.nama}
                  required
                  placeholder="Masukkan nama lengkap teknisi"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Username <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="username"
                  defaultValue={teknisi.username}
                  required
                  placeholder="Masukkan username"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <AtSign className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5 font-medium">
                Username digunakan untuk masuk ke dalam sistem.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Password Baru
              </label>
              <div className="relative">
                <input
                  type="password"
                  name="password"
                  placeholder="Kosongkan jika tidak ingin mengubah"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
              <p className="text-[11px] text-gray-400 mt-1.5 font-medium">
                Minimal 6 karakter jika ingin diubah.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2 flex items-center gap-1">
                Jabatan <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <select
                  name="jabatan"
                  defaultValue={teknisi.jabatan || ""}
                  required
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 font-medium outline-none focus:bg-white focus:ring-2 focus:ring-[#800020] appearance-none"
                >
                  <option value="" disabled className="text-gray-400">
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
                Divisi Utama <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <select
                  name="divisi"
                  defaultValue={teknisi.divisi || ""}
                  required
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 font-medium outline-none focus:bg-white focus:ring-2 focus:ring-[#800020] appearance-none"
                >
                  <option value="" disabled className="text-gray-400">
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

        {/* SECTION 2: INFORMASI TAMBAHAN */}
        <div className="bg-white p-7 md:p-8 rounded-3xl border border-gray-200/80 shadow-xs space-y-5">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
            <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100/80 text-[#800020]">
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
                Nomor HP / WhatsApp
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="noHp"
                  defaultValue={teknisi.noHp || ""}
                  placeholder="Contoh: 081234567890"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all placeholder:text-gray-400 font-medium"
                />
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Alamat Domisili
              </label>
              <div className="relative">
                <textarea
                  name="alamat"
                  rows={3}
                  defaultValue={teknisi.alamat || ""}
                  placeholder="Masukkan alamat lengkap tempat tinggal teknisi"
                  className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 pl-11 pr-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none transition-all resize-none placeholder:text-gray-400 font-medium"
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
            className="inline-flex items-center gap-2 bg-gradient-to-r from-[#800020] to-[#500010] hover:opacity-95 text-white text-xs font-bold px-7 py-3 rounded-2xl transition-all shadow-md hover:scale-[1.02] active:scale-[0.98]"
          >
            <UserCheck className="h-4 w-4" /> Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  );
}
