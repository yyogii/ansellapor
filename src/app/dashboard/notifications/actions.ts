"use server";

import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export interface TeknisiNotificationItem {
  id: string;
  title: string;
  message: string;
  badge: string;
  severity: "info" | "warning" | "urgent";
  isRead: boolean;
  createdAt: string;
}

function diffDaysFromToday(targetDate: Date): number {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetStart = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate(),
  );
  return Math.round(
    (targetStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24),
  );
}

function buildRemindersFromData(params: {
  activeProject: any;
  sudahLaporHariIni: boolean;
}): TeknisiNotificationItem[] {
  const { activeProject, sudahLaporHariIni } = params;
  const nowIso = new Date().toISOString();
  const reminders: TeknisiNotificationItem[] = [];

  const projectLabel =
    activeProject?.nama ||
    activeProject?.namaProject ||
    activeProject?.judul ||
    "Project Aktif";

  const targetHariKerja =
    Number(
      activeProject?.targetHariKerja ??
        activeProject?.targetHari ??
        activeProject?.durasiHari ??
        40,
    ) || 40;

  const startRaw =
    activeProject?.tanggalMulai ??
    activeProject?.startDate ??
    activeProject?.createdAt;

  // Hitung sisa hari menuju deadline:
  // Prioritaskan tanggalDeadline/deadline jika ada, atau hitung dari targetHariKerja sejak tanggalMulai
  let sisaHari: number | null = null;
  const deadlineRaw =
    activeProject?.tanggalDeadline ??
    activeProject?.deadline ??
    activeProject?.tanggalSelesai ??
    activeProject?.endDate;

  if (deadlineRaw) {
    const deadlineDate = new Date(deadlineRaw);
    if (!Number.isNaN(deadlineDate.getTime())) {
      sisaHari = diffDaysFromToday(deadlineDate);
    }
  } else if (startRaw) {
    const startDate = new Date(startRaw);
    if (!Number.isNaN(startDate.getTime())) {
      const elapsedDays = Math.max(0, diffDaysFromToday(startDate));
      sisaHari = targetHariKerja - elapsedDays;
    }
  }

  if (sisaHari !== null) {
    if (sisaHari < 0) {
      reminders.push({
        id: "reminder-deadline-overdue",
        title: "Peringatan Deadline Terlewati",
        message: `Tenggat pekerjaan ${projectLabel} sudah melewati batas waktu (${Math.abs(sisaHari)} hari lalu). Segera perbarui progres atau konfirmasi penyelesaian.`,
        badge: "Lewat Tenggat",
        severity: "urgent",
        isRead: false,
        createdAt: nowIso,
      });
    } else if (sisaHari >= 1 && sisaHari <= 7) {
      reminders.push({
        id: `reminder-deadline-h-${sisaHari}`,
        title: `Peringatan Deadline H-${sisaHari}`,
        message: `Sisa waktu pekerjaan ${projectLabel} tinggal ${sisaHari} hari lagi menuju target ${targetHariKerja} hari kerja.`,
        badge: `H-${sisaHari}`,
        severity: "urgent",
        isRead: false,
        createdAt: nowIso,
      });
    } else if (sisaHari === 7 || (sisaHari > 7 && sisaHari <= 10)) {
      reminders.push({
        id: "reminder-deadline-h-7",
        title: "Peringatan Deadline H-1 Minggu",
        message: `Pekerjaan ${projectLabel} memasuki pekan terakhir (sisa ${sisaHari} hari kerja). Pastikan seluruh tahapan berjalan sesuai target.`,
        badge: sisaHari === 7 ? "H-1 Minggu" : `H-${sisaHari}`,
        severity: "warning",
        isRead: false,
        createdAt: nowIso,
      });
    } else if (sisaHari >= 11 && sisaHari <= 14) {
      reminders.push({
        id: "reminder-deadline-h-14",
        title: "Peringatan Deadline H-2 Minggu",
        message: `Pekerjaan ${projectLabel} tinggal sekitar 2 minggu lagi (sisa ${sisaHari} hari kerja). Siapkan kebutuhan material dan jadwal kerja sejak dini.`,
        badge: sisaHari === 14 ? "H-2 Minggu" : `H-${sisaHari}`,
        severity: "info",
        isRead: false,
        createdAt: nowIso,
      });
    }
  }

  // Pengingat mengisi laporan harian jika hari ini belum ada laporan
  if (!sudahLaporHariIni) {
    reminders.push({
      id: "reminder-daily-report",
      title: "Pengingat Laporan Harian",
      message: `Anda belum mengisi laporan harian untuk hari ini pada ${projectLabel}. Silakan lengkapi laporan progres harian Anda.`,
      badge: "Laporan Harian",
      severity: "warning",
      isRead: false,
      createdAt: nowIso,
    });
  }

  return reminders;
}

// Ambil notifikasi pengingat milik user/teknisi yang sedang login
export async function getMyNotifications(): Promise<TeknisiNotificationItem[]> {
  try {
    const session = await getSession().catch(() => null);
    const sessionData = (session || {}) as any;
    const userId =
      sessionData.id || sessionData.userId || sessionData.sub || undefined;

    const dbAny = db as any;

    const activeProject = dbAny.project?.findFirst
      ? await dbAny.project.findFirst({
          orderBy: { createdAt: "desc" },
        })
      : null;

    let sudahLaporHariIni = false;
    if (dbAny.laporanHarian?.findFirst) {
      const now = new Date();
      const startOfDay = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
      );
      const endOfDay = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        23,
        59,
        59,
      );

      const reportToday = await dbAny.laporanHarian.findFirst({
        where: {
          createdAt: {
            gte: startOfDay,
            lte: endOfDay,
          },
          ...(userId ? { teknisiId: userId } : {}),
        },
      });
      sudahLaporHariIni = Boolean(reportToday);
    }

    const dynamicReminders = buildRemindersFromData({
      activeProject,
      sudahLaporHariIni,
    });

    // Jika tabel db.notification memang dipakai dan punya record untuk userId, ikut sertakan
    if (userId && dbAny.notification?.findMany) {
      const savedDbNotifs = await dbAny.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      });

      const mappedSaved: TeknisiNotificationItem[] = (savedDbNotifs || []).map(
        (n: any) => ({
          id: String(n.id),
          title: String(n.title || n.judul || "Notifikasi"),
          message: String(n.message || n.pesan || ""),
          badge: String(n.badge || "Info"),
          severity: "info",
          isRead: Boolean(n.isRead),
          createdAt:
            n.createdAt instanceof Date
              ? n.createdAt.toISOString()
              : String(n.createdAt || new Date().toISOString()),
        }),
      );

      return [...dynamicReminders, ...mappedSaved].slice(0, 15);
    }

    return dynamicReminders;
  } catch (error) {
    console.error("Gagal mengambil notifikasi:", error);
    return [];
  }
}

// Tandai sebuah notifikasi (atau semua) sebagai sudah dibaca jika ada di db.notification
export async function markNotificationAsRead(notificationId?: string) {
  try {
    const session = await getSession().catch(() => null);
    const sessionData = (session || {}) as any;
    const userId =
      sessionData.id || sessionData.userId || sessionData.sub || undefined;

    const dbAny = db as any;
    if (!dbAny.notification) return;

    if (notificationId && !notificationId.startsWith("reminder-")) {
      if (userId) {
        await dbAny.notification.updateMany({
          where: { id: notificationId, userId },
          data: { isRead: true },
        });
      } else {
        await dbAny.notification.update({
          where: { id: notificationId },
          data: { isRead: true },
        });
      }
    } else if (!notificationId && userId && dbAny.notification.updateMany) {
      await dbAny.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true },
      });
    }

    revalidatePath("/dashboard");
  } catch (error) {
    console.error("Gagal memperbarui status notifikasi:", error);
  }
}
