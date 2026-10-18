import { db } from "@/lib/db";

interface CreateNotificationParams {
  userId: string;
  title: string;
  message: string;
  link?: string;
}

// Fungsi untuk mengirim notifikasi ke satu user tertentu
export async function createNotification({
  userId,
  title,
  message,
  link,
}: CreateNotificationParams) {
  try {
    await db.notification.create({
      data: {
        userId,
        title,
        message,
        link,
      },
    });
  } catch (error) {
    console.error("Gagal membuat notifikasi:", error);
  }
}

// Fungsi bantuan untuk mengirim notifikasi ke SEMUA Admin
export async function notifyAllAdmins({
  title,
  message,
  link,
}: Omit<CreateNotificationParams, "userId">) {
  try {
    const admins = await db.user.findMany({
      where: { role: "ADMIN" },
    });

    const notificationsData = admins.map((admin) => ({
      userId: admin.id,
      title,
      message,
      link,
    }));

    if (notificationsData.length > 0) {
      await db.notification.createMany({
        data: notificationsData,
      });
    }
  } catch (error) {
    console.error("Gagal mengirim notifikasi ke admin:", error);
  }
}
