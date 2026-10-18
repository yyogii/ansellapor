"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

// Ambil notifikasi milik user yang sedang login
export async function getMyNotifications() {
  const session = await getSession();
  if (!session) return [];

  const sessionData = session as any;
  const userId = sessionData.id || sessionData.userId || sessionData.sub;
  if (!userId) return [];

  try {
    const notifications = await db.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 15, // Ambil 15 notifikasi terakhir agar panel tidak kepanjangan
    });
    return notifications;
  } catch (error) {
    console.error("Gagal mengambil notifikasi:", error);
    return [];
  }
}

// Tandai sebuah notifikasi (atau semua) sebagai sudah dibaca
export async function markNotificationAsRead(notificationId?: string) {
  const session = await getSession();
  if (!session) return;

  const sessionData = session as any;
  const userId = sessionData.id || sessionData.userId || sessionData.sub;

  try {
    if (notificationId) {
      await db.notification.update({
        where: { id: notificationId },
        data: { isRead: true },
      });
    } else {
      // Jika ID tidak diisi, tandai semua milik user ini sebagai read
      await db.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
    }
    revalidatePath("/dashboard");
  } catch (error) {
    console.error("Gagal memperbarui status notifikasi:", error);
  }
}
