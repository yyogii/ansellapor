import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import TechnicianAnnouncementFeed from "./TechnicianAnnouncementFeed";

const PAGE_PATH = "/info/pengumuman";
const ADMIN_PAGE_PATH = "/admin/ansell-info/pengumuman";

// ===============================
// SERVER ACTION: TOGGLE LIKE TEKNISI
// ===============================
async function toggleLikeAction(formData: FormData) {
  "use server";

  const announcementId = String(formData.get("announcementId") ?? "");
  const userId = String(formData.get("userId") ?? "");

  if (!announcementId || !userId) return;

  const existingLike = await db.announcementLike.findUnique({
    where: {
      announcementId_userId: {
        announcementId,
        userId,
      },
    },
  });

  if (existingLike) {
    await db.announcementLike.delete({
      where: { id: existingLike.id },
    });
  } else {
    await db.announcementLike.create({
      data: {
        announcementId,
        userId,
      },
    });
  }

  revalidatePath(PAGE_PATH);
  revalidatePath(ADMIN_PAGE_PATH);
}

// ===============================
// SERVER ACTION: TAMBAH KOMENTAR TEKNISI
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
  revalidatePath(ADMIN_PAGE_PATH);
}

// ===============================
// HALAMAN UTAMA PENGUMUMAN TEKNISI
// ===============================
export default async function PengumumanTeknisiPage() {
  const session = await getSession();

  if (!session?.id) {
    redirect("/login");
  }

  const teknisi = await db.user.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      nama: true,
      divisi: true,
    },
  });

  if (!teknisi) {
    redirect("/login");
  }

  const targetDivisi = teknisi.divisi;

  // Fetch Pengumuman lengkap dengan relasi likes & comments + user-nya
  const announcements = await db.announcement.findMany({
    where: {
      OR: [
        { targetMention: "ALL" },
        ...(targetDivisi ? [{ targetMention: targetDivisi }] : []),
      ],
    },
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

  // Format data untuk dikirim ke komponen Client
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
    <TechnicianAnnouncementFeed
      announcements={feedData}
      currentUserId={teknisi.id}
      technicianName={teknisi.nama}
      technicianDivision={targetDivisi ?? ""}
      toggleLikeAction={toggleLikeAction}
      addCommentAction={addCommentAction}
    />
  );
}
