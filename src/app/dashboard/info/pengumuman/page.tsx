import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import TechnicianAnnouncementFeed from "./TechnicianAnnouncementFeed";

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

  const announcements = await db.announcement.findMany({
    where: {
      OR: [
        { targetMention: "ALL" },
        ...(targetDivisi ? [{ targetMention: targetDivisi }] : []),
      ],
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  const feedData = announcements.map((item) => ({
    id: item.id,
    judul: item.judul,
    isi: item.isi,
    targetMention: item.targetMention,
    createdAt: item.createdAt.toISOString(),
  }));

  return (
    <TechnicianAnnouncementFeed
      announcements={feedData}
      technicianName={teknisi.nama}
      technicianDivision={targetDivisi ?? ""}
    />
  );
}
