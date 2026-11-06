import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import {
  Megaphone,
  Plus,
  Users,
  Send,
  BellRing,
  CalendarDays,
} from "lucide-react";
import AnnouncementFeed from "./AnnouncementFeed";

const PAGE_PATH = "/admin/ansell-info/pengumuman";
const TECH_PAGE_PATH = "/info/pengumuman"; // Path halaman teknisi jika ada

// ===============================
// SERVER ACTION: TAMBAH PENGUMUMAN
// ===============================
async function createPengumumanAction(formData: FormData) {
  "use server";

  const judul = String(formData.get("judul") ?? "").trim();
  const isi = String(formData.get("isi") ?? "").trim();
  const targetMention = String(formData.get("targetMention") ?? "ALL");

  const allowedTargets = ["ALL", "CAGES", "VENTILASI", "ELECTRICAL"];

  if (!judul || !isi || !allowedTargets.includes(targetMention)) {
    return;
  }

  await db.announcement.create({
    data: {
      judul,
      isi,
      targetMention,
    },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath(TECH_PAGE_PATH);
}

// ===============================
// SERVER ACTION: HAPUS PENGUMUMAN
// ===============================
async function deletePengumumanAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "");

  if (!id) return;

  await db.announcement.delete({
    where: { id },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath(TECH_PAGE_PATH);
}

// ===============================
// SERVER ACTION: TOGGLE LIKE
// ===============================
async function toggleLikeAction(formData: FormData) {
  "use server";

  const announcementId = String(formData.get("announcementId") ?? "");
  const userId = String(formData.get("userId") ?? "");

  if (!announcementId || !userId) return;

  // Cek apakah user sudah pernah like sebelumnya
  const existingLike = await db.announcementLike.findUnique({
    where: {
      announcementId_userId: {
        announcementId,
        userId,
      },
    },
  });

  if (existingLike) {
    // Unlike (Hapus)
    await db.announcementLike.delete({
      where: { id: existingLike.id },
    });
  } else {
    // Like (Buat baru)
    await db.announcementLike.create({
      data: {
        announcementId,
        userId,
      },
    });
  }

  revalidatePath(PAGE_PATH);
  revalidatePath(TECH_PAGE_PATH);
}

// ===============================
// SERVER ACTION: TAMBAH KOMENTAR
// ===============================
async function addCommentAction(formData: FormData) {
  "use server";

  const announcementId = String(formData.get("announcementId") ?? "");
  const userId = String(formData.get("userId") ?? "");
  const isi = String(formData.get("isi") ?? "").trim();

  if (!announcementId || !userId || !isi) return;

  await db.announcementComment.create({
    data: {
      announcementId,
      userId,
      isi,
    },
  });

  revalidatePath(PAGE_PATH);
  revalidatePath(TECH_PAGE_PATH);
}

// ===============================
// HALAMAN PENGUMUMAN ADMIN
// ===============================
export default async function PengumumanAdminPage() {
  // Ambil data admin yang sedang aktif (contoh mengambil user admin pertama atau dari session)
  // Sesuaikan pengambilan currentAdmin sesuai sistem auth Anda
  const adminUser = await db.user.findFirst({
    where: { role: "ADMIN" },
  });

  const currentUserId = adminUser ? adminUser.id : "";

  // Ambil data pengumuman lengkap dengan relasi likes & comments dari database
  const announcements = await db.announcement.findMany({
    include: {
      likes: true,
      comments: {
        include: {
          user: {
            select: {
              id: true,
              nama: true,
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: "asc",
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  // Format data untuk komponen client
  const feedData = announcements.map((item) => ({
    id: item.id,
    judul: item.judul,
    isi: item.isi,
    targetMention: item.targetMention,
    createdAt: item.createdAt.toISOString(),
    likes: item.likes.map((l) => ({ id: l.id, userId: l.userId })),
    comments: item.comments.map((c) => ({
      id: c.id,
      isi: c.isi,
      createdAt: c.createdAt.toISOString(),
      user: {
        id: c.user.id,
        nama: c.user.nama,
        role: c.user.role,
      },
    })),
  }));

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-6 pb-12 font-sans">
      {/* HEADER BANNER */}
      <section className="relative isolate overflow-hidden rounded-[28px] border border-rose-950/20 bg-gradient-to-r from-[#35000e] via-[#850024] to-[#3b0010] px-6 py-8 text-white shadow-xl md:px-9 md:py-10">
        <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.04]" />
        <div className="absolute -bottom-32 right-1/3 h-64 w-64 rounded-full border-[30px] border-white/[0.04]" />

        <div className="relative z-10 flex items-center gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-rose-300/20 bg-white/10 text-rose-200 shadow-inner backdrop-blur">
            <Megaphone size={32} />
          </div>

          <div className="min-w-0">
            <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-rose-300/20 bg-black/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-rose-200">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
              Ansell Info Hub
            </span>

            <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
              Pengumuman & Mention Tim
            </h1>

            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-rose-100/80">
              Informasi penting, pengumuman terbaru, dan mention untuk seluruh
              teknisi ANSELLAPOR.
            </p>
          </div>
        </div>
      </section>

      {/* GRID UTAMA */}
      <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[390px_minmax(0,1fr)]">
        {/* FORM BUAT PENGUMUMAN */}
        <aside className="rounded-[26px] border border-slate-200 bg-white p-5 shadow-sm md:p-6 xl:sticky xl:top-6">
          <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-[#850024]">
              <Plus size={23} />
            </div>

            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Buat Pengumuman Baru
              </h2>

              <p className="mt-0.5 text-xs text-slate-400">
                Bagikan informasi penting untuk tim teknisi
              </p>
            </div>
          </div>

          <form action={createPengumumanAction} className="space-y-5">
            <div>
              <label
                htmlFor="judul"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Judul Pengumuman <span className="text-rose-600">*</span>
              </label>

              <input
                id="judul"
                type="text"
                name="judul"
                required
                maxLength={120}
                placeholder="Masukkan judul pengumuman..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#850024] focus:bg-white focus:ring-4 focus:ring-rose-900/5"
              />
            </div>

            <div>
              <label
                htmlFor="isi"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Isi Pengumuman <span className="text-rose-600">*</span>
              </label>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-[#850024] focus-within:ring-4 focus-within:ring-rose-900/5">
                <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2.5">
                  <span className="text-xs font-bold text-slate-500">
                    Pesan untuk tim
                  </span>

                  <span className="ml-auto text-[10px] text-slate-400">
                    ANSELLAPOR
                  </span>
                </div>

                <textarea
                  id="isi"
                  name="isi"
                  required
                  rows={7}
                  maxLength={5000}
                  placeholder="Tuliskan informasi, instruksi, atau pengumuman untuk teknisi..."
                  className="w-full resize-y border-0 bg-white px-4 py-4 text-sm leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 focus:ring-0"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="targetMention"
                className="mb-2 block text-sm font-bold text-slate-700"
              >
                Target Mention
              </label>

              <div className="relative">
                <Users
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#850024]"
                />

                <select
                  id="targetMention"
                  name="targetMention"
                  defaultValue="ALL"
                  required
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-[#850024] focus:bg-white focus:ring-4 focus:ring-rose-900/5"
                >
                  <option value="ALL">📢 Semua Teknisi (All Team)</option>
                  <option value="CAGES">Divisi Cages</option>
                  <option value="VENTILASI">Divisi Ventilasi</option>
                  <option value="ELECTRICAL">Divisi Electrical</option>
                </select>
              </div>

              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                Pilih tim penerima informasi pengumuman.
              </p>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5">
              <div className="flex items-start gap-3">
                <BellRing
                  size={18}
                  className="mt-0.5 shrink-0 text-[#850024]"
                />

                <p className="text-xs leading-relaxed text-slate-600">
                  Pengumuman akan disimpan ke database dan ditampilkan pada feed
                  setelah diterbitkan.
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#92002b] to-[#570016] px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-rose-950/10 transition hover:-translate-y-0.5 hover:shadow-xl active:translate-y-0"
            >
              <Send size={17} />
              Terbitkan Pengumuman
            </button>
          </form>
        </aside>

        {/* FEED PENGUMUMAN */}
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Feed Pengumuman
              </h2>

              <p className="mt-1 text-xs text-slate-400">
                Informasi dan aktivitas terbaru tim ANSELLAPOR
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 shadow-sm">
              <CalendarDays size={14} className="text-[#850024]" />
              {announcements.length} Postingan
            </div>
          </div>

          {/* KOMPONEN FEED DENGAN CURRENT USER ID */}
          <AnnouncementFeed
            announcements={feedData}
            currentUserId={currentUserId}
            deleteAction={deletePengumumanAction}
            toggleLikeAction={toggleLikeAction}
            addCommentAction={addCommentAction}
          />
        </div>
      </section>
    </main>
  );
}
