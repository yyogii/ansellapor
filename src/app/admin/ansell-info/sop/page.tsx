import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import {
  CheckSquare,
  Plus,
  Trash2,
  ShieldAlert,
  FileText,
  ExternalLink,
  BookOpen,
} from "lucide-react";
import SuccessToast from "@/components/SuccessToast";

export const dynamic = "force-dynamic";

function normalizeDivisiTarget(kategori: string, divisiTarget: string): string {
  const kat = String(kategori || "")
    .trim()
    .toUpperCase();
  const target = String(divisiTarget || "")
    .trim()
    .toUpperCase();

  if (kat === "SOP_ALL") return "ALL";
  if (!target || target === "SEMUA" || target === "UMUM") return "ALL";
  return target;
}

function revalidateSopRoutes() {
  revalidatePath("/admin/ansell-info/sop");
  revalidatePath("/teknisi/sop");
}

async function createSopAction(formData: FormData) {
  "use server";

  const judul = String(formData.get("judul") ?? "").trim();
  const kategori = String(formData.get("kategori") ?? "SOP_ALL")
    .trim()
    .toUpperCase();
  const rawDivisi = String(formData.get("divisiTarget") ?? "ALL");
  const rawLink = String(formData.get("linkFile") ?? "").trim();
  const deskripsi = String(formData.get("deskripsi") ?? "").trim();

  if (!judul || !kategori) return;

  const divisiTarget = normalizeDivisiTarget(kategori, rawDivisi);

  await db.sopItem.create({
    data: {
      judul,
      kategori,
      divisiTarget,
      linkFile: rawLink || "#",
      deskripsi: deskripsi || null,
    },
  });

  revalidateSopRoutes();
}

async function deleteSopAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();
  if (!id) return;

  await db.sopItem.delete({
    where: { id },
  });

  revalidateSopRoutes();
}

export default async function SopAdminPage({
  searchParams,
}: {
  searchParams?: Promise<{ success?: string }> | { success?: string };
}) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  const successMessage = resolvedParams?.success;

  let sopList: Awaited<ReturnType<typeof db.sopItem.findMany>> = [];

  try {
    sopList = await db.sopItem.findMany({
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error("Gagal memuat daftar SOP & K3:", error);
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12 font-sans">
      {successMessage && (
        <SuccessToast message={decodeURIComponent(successMessage)} />
      )}

      {/* HEADER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#400010] via-[#800020] to-[#200008] p-8 text-white shadow-xl border border-rose-950/25 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="relative z-10 flex items-center gap-5">
          <div className="p-3.5 rounded-2xl bg-[#800020]/30 border border-rose-500/30 text-rose-400 backdrop-blur-md shadow-inner">
            <CheckSquare className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-rose-950/60 px-3.5 py-1 text-xs font-semibold text-rose-300 border border-rose-900/50 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              Standard Operating Procedure & K3
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Kelola SOP & Panduan K3
            </h1>
            <p className="text-slate-300 text-xs md:text-sm font-medium leading-relaxed">
              Pusat dokumen standar kerja teknisi dan pedoman keselamatan kerja
              lapangan.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* KOLOM KIRI: FORM TAMBAH SOP / K3 */}
        <div className="bg-white p-6 md:p-7 rounded-3xl border border-gray-200/80 shadow-xs space-y-6 lg:sticky lg:top-8">
          <div className="flex items-center gap-3 pb-4 border-b border-gray-100 text-[#800020]">
            <div className="p-2.5 bg-rose-50 rounded-2xl border border-rose-100 text-[#800020]">
              <Plus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                Tambah Dokumen Baru
              </h2>
              <p className="text-xs text-gray-400 font-medium">
                Pilih jenis kategori SOP atau K3.
              </p>
            </div>
          </div>

          <form action={createSopAction} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Judul Dokumen <span className="text-[#800020]">*</span>
              </label>
              <input
                type="text"
                name="judul"
                required
                placeholder="Cth: SOP Instalasi Panel Kelistrikan"
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Kategori <span className="text-[#800020]">*</span>
              </label>
              <select
                name="kategori"
                required
                defaultValue="SOP_ALL"
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all"
              >
                <option value="SOP_ALL">📋 SOP Semua Teknisi (All)</option>
                <option value="SOP_DIVISI">🏢 SOP Per Divisi Khusus</option>
                <option value="K3">🛡️ Panduan K3 Lapangan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Target Divisi (Jika SOP Divisi)
              </label>
              <select
                name="divisiTarget"
                defaultValue="ALL"
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all"
              >
                <option value="ALL">Semua Divisi / Umum</option>
                <option value="CAGES">Cages</option>
                <option value="VENTILASI">Ventilasi</option>
                <option value="ELECTRICAL">Electrical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Link Dokumen / File (PDF / GDrive)
              </label>
              <input
                type="url"
                name="linkFile"
                placeholder="https://drive.google.com/..."
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Deskripsi / Ringkasan
              </label>
              <textarea
                name="deskripsi"
                rows={3}
                placeholder="Deskripsi singkat mengenai isi dokumen SOP atau K3 ini..."
                className="w-full rounded-2xl border border-gray-200 bg-gray-50/50 px-4 py-3 text-xs text-gray-900 focus:bg-white focus:ring-2 focus:ring-[#800020] focus:border-transparent outline-none font-medium transition-all resize-none"
              ></textarea>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#800020] to-[#500010] hover:opacity-95 text-white text-xs font-bold px-6 py-3.5 rounded-2xl transition-all shadow-md active:scale-98 cursor-pointer"
            >
              <BookOpen className="h-4 w-4" /> Simpan Dokumen SOP
            </button>
          </form>
        </div>

        {/* KOLOM KANAN: CARD LIST SOP & K3 */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-gray-800">
              Daftar SOP & K3 Aktif ({sopList.length})
            </h2>
          </div>

          {sopList.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-3">
              <div className="w-12 h-12 bg-rose-50 text-[#800020] rounded-2xl flex items-center justify-center mx-auto border border-rose-100">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-xs font-bold text-gray-700">
                Belum ada dokumen SOP atau K3
              </p>
              <p className="text-[11px] text-gray-400">
                Gunakan form di samping untuk menambahkan panduan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sopList.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs hover:border-rose-300 transition-all flex flex-col justify-between space-y-4 relative group"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase ${
                          item.kategori === "K3"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-blue-50 text-blue-700 border border-blue-100"
                        }`}
                      >
                        {item.kategori === "K3" ? (
                          <ShieldAlert className="h-3 w-3" />
                        ) : (
                          <FileText className="h-3 w-3" />
                        )}
                        {item.kategori}{" "}
                        {item.divisiTarget !== "ALL" &&
                          `• ${item.divisiTarget}`}
                      </span>

                      <form action={deleteSopAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          title="Hapus Dokumen"
                          className="p-2 rounded-xl bg-gray-50 text-gray-400 hover:bg-rose-50 hover:text-[#800020] transition-all border border-gray-100 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>

                    <h3 className="text-sm font-extrabold text-gray-900 tracking-tight">
                      {item.judul}
                    </h3>
                    <p className="text-xs text-gray-500 font-medium leading-relaxed line-clamp-3">
                      {item.deskripsi || "Tidak ada deskripsi tambahan."}
                    </p>
                  </div>

                  {item.linkFile && item.linkFile !== "#" && (
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                      <a
                        href={item.linkFile}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#800020] hover:underline"
                      >
                        Buka Dokumen / File{" "}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
