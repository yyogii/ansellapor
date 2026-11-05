import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import {
  Megaphone,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Users,
  Building2,
  Send,
  AlertCircle,
} from "lucide-react";
import SuccessToast from "@/components/SuccessToast";

// Server Action untuk Tambah Pengumuman
async function createPengumumanAction(formData: FormData) {
  "use server";

  const judul = formData.get("judul") as string;
  const isi = formData.get("isi") as string;
  const targetMention = formData.get("targetMention") as string; // "ALL" atau nama divisi

  if (!judul || !isi || !targetMention) return;

  await db.announcement.create({
    data: {
      judul,
      isi,
      targetMention,
      createdAt: new Date(),
    },
  });

  revalidatePath("/admin/ansell-info/pengumuman");
}

// Server Action untuk Hapus Pengumuman
async function deletePengumumanAction(formData: FormData) {
  "use server";
  const id = formData.get("id") as string;
  if (!id) return;

  await db.announcement.delete({
    where: { id },
  });

  revalidatePath("/admin/ansell-info/pengumuman");
}

export default async function PengumumanAdminPage({
  searchParams,
}: {
  searchParams: { success?: string; edit?: string };
}) {
  const successMessage = searchParams?.success;

  // Ambil daftar pengumuman diurutkan dari yang terbaru
  const announcements = await db.announcement.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 font-sans">
      {successMessage && (
        <SuccessToast message={decodeURIComponent(successMessage)} />
      )}

      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="relative z-10 flex items-center gap-5">
          <div className="p-3.5 rounded-2xl bg-[#800020]/30 border border-rose-500/30 text-rose-400 backdrop-blur-md shadow-inner">
            <Megaphone className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-rose-950/60 px-3.5 py-1 text-xs font-semibold text-rose-300 border border-rose-900/50 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              Ansell Info Hub
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Pengumuman & Mention Tim
            </h1>
            <p className="text-slate-300 text-xs md:text-sm font-medium leading-relaxed">
              Buat dan kelola siaran informasi atau instruksi penting untuk
              teknisi lapangan.
            </p>
          </div>
        </div>
      </div>

      {/* GRID UTAMA: FORM TAMBAH & LIST PENGUMUMAN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* KOLOM KIRI: FORM TAMBAH PENGUMUMAN */}
        <div className="bg-white p-6 md:p-7 rounded-3xl border border-gray-200/80 shadow-xs space-y-6 lg:sticky lg:top-8">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
            <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020]">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Buat Pengumuman Baru
              </h2>
              <p className="text-xs text-gray-400 font-medium">
                Pilih target mention penerima pesan.
              </p>
            </div>
          </div>

          <form action={createPengumumanAction} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Judul Pengumuman <span className="text-[#800020]">*</span>
              </label>
              <input
                type="text"
                name="judul"
                required
                placeholder="Cth: Maintenance Server & K3 Minggu Ini"
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Target Mention (Penerima){" "}
                <span className="text-[#800020]">*</span>
              </label>
              <select
                name="targetMention"
                required
                defaultValue="ALL"
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all"
              >
                <option value="ALL">📢 Semua Teknisi (All Team)</option>
                <option value="CAGES">⚙️ Divisi Cages</option>
                <option value="VENTILASI">💨 Divisi Ventilasi</option>
                <option value="ELECTRICAL">⚡ Divisi Electrical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Isi Pengumuman / Pesan <span className="text-[#800020]">*</span>
              </label>
              <textarea
                name="isi"
                required
                rows={4}
                placeholder="Tuliskan detail instruksi atau informasi penting di sini..."
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all resize-none"
              ></textarea>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#800020] to-[#500010] hover:opacity-95 text-white text-xs font-bold px-6 py-3.5 rounded-2xl transition-all shadow-md active:scale-98"
            >
              <Send className="h-4 w-4" /> Terbitkan Pengumuman
            </button>
          </form>
        </div>

        {/* KOLOM KANAN: CARD LIST PENGUMUMAN BERURUT */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800">
              Riwayat Pengumuman ({announcements.length})
            </h2>
            <span className="text-[11px] text-gray-400 font-medium">
              Urutan berdasarkan postingan terbaru
            </span>
          </div>

          {announcements.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-rose-50 text-[#800020] rounded-2xl flex items-center justify-center mx-auto border border-rose-100">
                <AlertCircle className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold text-gray-700">
                Belum ada pengumuman diterbitkan
              </p>
              <p className="text-[11px] text-gray-400">
                Gunakan form di samping untuk membuat siaran informasi baru.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {announcements.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs hover:border-rose-300 transition-all space-y-4 relative group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${
                            item.targetMention === "ALL"
                              ? "bg-purple-50 text-purple-700 border border-purple-100"
                              : "bg-blue-50 text-blue-700 border border-blue-100"
                          }`}
                        >
                          {item.targetMention === "ALL" ? (
                            <Users className="h-3 w-3" />
                          ) : (
                            <Building2 className="h-3 w-3" />
                          )}
                          Mention: {item.targetMention}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-400">
                          <Calendar className="h-3 w-3" />
                          {new Date(item.createdAt).toLocaleDateString(
                            "id-ID",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}
                        </span>
                      </div>
                      <h3 className="text-base font-extrabold text-gray-900 tracking-tight">
                        {item.judul}
                      </h3>
                    </div>

                    {/* TOMBOL HAPUS */}
                    <form action={deletePengumumanAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <button
                        type="submit"
                        title="Hapus Pengumuman"
                        className="p-2 rounded-xl bg-gray-50 text-gray-400 hover:bg-rose-50 hover:text-[#800020] transition-all border border-gray-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </div>

                  <p className="text-xs text-gray-600 font-medium leading-relaxed whitespace-pre-line bg-gray-50/50 p-4 rounded-2xl border border-gray-100">
                    {item.isi}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
