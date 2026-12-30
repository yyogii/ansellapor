"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Calendar,
  MapPin,
  Users,
  ArrowUpRight,
  FileDown,
  Filter,
  ArrowUpDown,
  CheckCircle2,
  Search,
  CheckCheck,
  Loader2,
  X,
  AlertTriangle,
} from "lucide-react";
import DeleteProjectButton from "@/components/DeleteProjectButton";
import SuccessModal from "@/components/SuccessModal";
import { selesaikanProjectAction } from "@/app/admin/project/actions";

type FilterStatus = "ALL" | "AKTIF" | "TIDAK_AKTIF" | "SELESAI";
type SortMode = "PRIORITY_ACTIVE" | "PROGRESS_DESC" | "DEADLINE_ASC";
type BaseDivision = "ELECTRICAL" | "VENTILASI" | "CAGES";

interface ActiveAssignment {
  projectId: string;
  projectNama: string;
}

interface ModuleProgressItem {
  key: string;
  label: string;
  progress: number;
  isCustom: boolean;
  baseDivisi: BaseDivision;
}

interface TeknisiAssignmentSummary {
  total: number;
  electrical: number;
  ventilasi: number;
  cages: number;
  shortText: string;
  standbyCount: number;
  otherProjectCount: number;
  otherProjectNames: string[];
}

interface EnrichedProject {
  raw: any;
  category: "AKTIF" | "TIDAK_AKTIF" | "SELESAI";
  statusLabel: string;
  progress: {
    electrical: number;
    ventilasi: number;
    cages: number;
    total: number;
    modules: ModuleProgressItem[];
  };
  teknisi: TeknisiAssignmentSummary;
  targetDate: any;
}

function normalize(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toUpperCase();
}

function parseCustomSubCategory(subKategori: unknown): string | null {
  const clean = normalize(subKategori);
  if (!clean.startsWith("CAT:")) return null;
  const parts = clean.split(":").filter(Boolean);
  return parts[1] || null;
}

function toBaseDivisi(raw: unknown): BaseDivision {
  const upper = normalize(raw);
  if (upper.includes("CAGE")) return "CAGES";
  if (upper.includes("VENT")) return "VENTILASI";
  return "ELECTRICAL";
}

function resolveProjectCategory(
  proj: any,
): "AKTIF" | "TIDAK_AKTIF" | "SELESAI" {
  const rawStatus = normalize(proj?.status);

  if (
    rawStatus.includes("SELESAI") ||
    rawStatus.includes("DONE") ||
    rawStatus.includes("COMPLETED") ||
    rawStatus.includes("FINISH")
  ) {
    return "SELESAI";
  }

  if (
    rawStatus.includes("TIDAK AKTIF") ||
    rawStatus.includes("TIDAK_AKTIF") ||
    rawStatus.includes("NONAKTIF") ||
    rawStatus.includes("INACTIVE") ||
    rawStatus.includes("HOLD") ||
    rawStatus.includes("PENDING")
  ) {
    return "TIDAK_AKTIF";
  }

  return "AKTIF";
}

function getDisplayStatusLabel(
  proj: any,
  category: "AKTIF" | "TIDAK_AKTIF" | "SELESAI",
): string {
  if (category === "SELESAI") {
    return proj?.status ? String(proj.status) : "Selesai";
  }
  if (category === "TIDAK_AKTIF") {
    return proj?.status ? String(proj.status) : "Tidak Aktif";
  }
  return proj?.status ? String(proj.status) : "Aktif";
}

function calculateProjectProgress(project: any) {
  const masterPekerjaan = project.masterPekerjaan ?? [];
  const laporanHarian = project.laporanHarian ?? [];
  const teknisiList = project.teknisiList ?? [];

  const completedTaskIds = new Set<string>();
  for (const laporan of laporanHarian) {
    for (const detail of laporan.detailPekerjaan ?? []) {
      if (detail.isCompleted && detail.masterPekerjaanId) {
        completedTaskIds.add(String(detail.masterPekerjaanId));
      }
    }
  }

  const buckets = new Map<
    string,
    {
      key: string;
      label: string;
      isCustom: boolean;
      baseDivisi: BaseDivision;
      taskIds: Set<string>;
    }
  >();

  for (const task of masterPekerjaan) {
    const customName = parseCustomSubCategory(task.subKategori);
    const baseDivisi = toBaseDivisi(task.kategori || task.divisi);
    const key = customName ? `CAT:${customName}` : baseDivisi;
    const label = customName
      ? customName.replace(/_/g, " ")
      : baseDivisi === "ELECTRICAL"
        ? "Electrical"
        : baseDivisi === "CAGES"
          ? "Cages"
          : "Ventilasi";

    const current = buckets.get(key) ?? {
      key,
      label,
      isCustom: Boolean(customName),
      baseDivisi,
      taskIds: new Set<string>(),
    };

    if (task.id != null) {
      current.taskIds.add(String(task.id));
    }
    buckets.set(key, current);
  }

  if (buckets.size === 0 && teknisiList.length > 0) {
    for (const tech of teknisiList) {
      const baseDivisi = toBaseDivisi(tech.divisi);
      if (!buckets.has(baseDivisi)) {
        buckets.set(baseDivisi, {
          key: baseDivisi,
          label:
            baseDivisi === "ELECTRICAL"
              ? "Electrical"
              : baseDivisi === "CAGES"
                ? "Cages"
                : "Ventilasi",
          isCustom: false,
          baseDivisi,
          taskIds: new Set<string>(),
        });
      }
    }
  }

  const modules: ModuleProgressItem[] = Array.from(buckets.values()).map(
    (b) => {
      const totalTasks = b.taskIds.size;
      let doneCount = 0;
      for (const taskId of b.taskIds) {
        if (completedTaskIds.has(taskId)) doneCount += 1;
      }
      const percent =
        totalTasks > 0
          ? Math.min(100, Math.round((doneCount / totalTasks) * 100))
          : 0;

      return {
        key: b.key,
        label: b.label,
        progress: percent,
        isCustom: b.isCustom,
        baseDivisi: b.baseDivisi,
      };
    },
  );

  const baseSum: Record<BaseDivision, number[]> = {
    ELECTRICAL: [],
    VENTILASI: [],
    CAGES: [],
  };

  for (const m of modules) {
    baseSum[m.baseDivisi].push(m.progress);
  }

  const avgOf = (arr: number[]) =>
    arr.length > 0
      ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length)
      : 0;

  const totalAkumulasi =
    modules.length > 0
      ? Math.round(
          modules.reduce((acc, m) => acc + m.progress, 0) / modules.length,
        )
      : 0;

  return {
    electrical: avgOf(baseSum.ELECTRICAL),
    ventilasi: avgOf(baseSum.VENTILASI),
    cages: avgOf(baseSum.CAGES),
    total: Math.min(totalAkumulasi, 100),
    modules,
  };
}

function formatDateId(dateInput: unknown): string {
  if (!dateInput) return "-";
  const d = new Date(String(dateInput));
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getTeknisiSummary(
  proj: any,
  activeAssignmentsByTeknisi: Record<string, ActiveAssignment[]>,
  activeModules: ModuleProgressItem[],
): TeknisiAssignmentSummary {
  const teknisiList = proj.teknisiList ?? [];
  const countElectrical = teknisiList.filter(
    (t: any) => normalize(t.divisi) === "ELECTRICAL",
  ).length;
  const countVentilasi = teknisiList.filter(
    (t: any) => normalize(t.divisi) === "VENTILASI",
  ).length;
  const countCages = teknisiList.filter(
    (t: any) => normalize(t.divisi) === "CAGES",
  ).length;

  let standbyCount = 0;
  let otherProjectCount = 0;
  const otherProjectNamesSet = new Set<string>();

  for (const t of teknisiList) {
    const techId = String(t?.teknisiId ?? "");
    const assignments = activeAssignmentsByTeknisi[techId] ?? [];
    const otherActive = assignments.filter((a) => a.projectId !== proj.id);

    if (otherActive.length > 0) {
      otherProjectCount += 1;
      for (const a of otherActive) {
        if (a.projectNama) otherProjectNamesSet.add(a.projectNama);
      }
    } else {
      standbyCount += 1;
    }
  }

  const activeDivisions = new Set(activeModules.map((m) => m.baseDivisi));
  const parts: string[] = [];
  if (activeDivisions.has("ELECTRICAL") || countElectrical > 0) {
    parts.push(`${countElectrical} Elec`);
  }
  if (activeDivisions.has("VENTILASI") || countVentilasi > 0) {
    parts.push(`${countVentilasi} Vent`);
  }
  if (activeDivisions.has("CAGES") || countCages > 0) {
    parts.push(`${countCages} Cage`);
  }

  return {
    total: teknisiList.length,
    electrical: countElectrical,
    ventilasi: countVentilasi,
    cages: countCages,
    shortText:
      parts.length > 0 ? parts.join(" | ") : `${teknisiList.length} Teknisi`,
    standbyCount,
    otherProjectCount,
    otherProjectNames: Array.from(otherProjectNamesSet),
  };
}

export default function AdminProjectDashboardClient({
  projects = [],
  activeAssignmentsByTeknisi = {},
}: {
  projects: any[];
  activeAssignmentsByTeknisi?: Record<string, ActiveAssignment[]>;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("PRIORITY_ACTIVE");
  const [searchQuery, setSearchQuery] = useState("");
  const [completingProjectId, setCompletingProjectId] = useState<string | null>(
    null,
  );
  const [confirmTarget, setConfirmTarget] = useState<EnrichedProject | null>(
    null,
  );
  const [feedbackModal, setFeedbackModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  }>({
    isOpen: false,
    title: "",
    message: "",
  });

  const enrichedProjects: EnrichedProject[] = useMemo(() => {
    return projects.map((proj) => {
      const category = resolveProjectCategory(proj);
      const statusLabel = getDisplayStatusLabel(proj, category);
      const progress = calculateProjectProgress(proj);
      const teknisi = getTeknisiSummary(
        proj,
        activeAssignmentsByTeknisi,
        progress.modules,
      );
      const targetDate = proj.targetSelesai || proj.target || proj.createdAt;

      return {
        raw: proj,
        category,
        statusLabel,
        progress,
        teknisi,
        targetDate,
      };
    });
  }, [projects, activeAssignmentsByTeknisi]);

  const counts = useMemo(
    () => ({
      ALL: enrichedProjects.length,
      AKTIF: enrichedProjects.filter((p) => p.category === "AKTIF").length,
      TIDAK_AKTIF: enrichedProjects.filter((p) => p.category === "TIDAK_AKTIF")
        .length,
      SELESAI: enrichedProjects.filter((p) => p.category === "SELESAI").length,
    }),
    [enrichedProjects],
  );

  const filteredAndSortedProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = enrichedProjects.filter((item) => {
      if (statusFilter !== "ALL" && item.category !== statusFilter) {
        return false;
      }

      if (!q) return true;

      const nama = String(item.raw.nama ?? "").toLowerCase();
      const lokasi = String(item.raw.lokasi ?? "").toLowerCase();
      const quotation = String(
        item.raw.quotationNumber || item.raw.qty || "",
      ).toLowerCase();

      return nama.includes(q) || lokasi.includes(q) || quotation.includes(q);
    });

    const categoryRank: Record<"AKTIF" | "TIDAK_AKTIF" | "SELESAI", number> = {
      AKTIF: 1,
      TIDAK_AKTIF: 2,
      SELESAI: 3,
    };

    return [...filtered].sort((a, b) => {
      if (sortMode === "PRIORITY_ACTIVE") {
        const rankDiff = categoryRank[a.category] - categoryRank[b.category];
        if (rankDiff !== 0) return rankDiff;
        return (
          new Date(b.raw.createdAt || 0).getTime() -
          new Date(a.raw.createdAt || 0).getTime()
        );
      }

      if (sortMode === "PROGRESS_DESC") {
        if (statusFilter === "ALL") {
          const rankDiff = categoryRank[a.category] - categoryRank[b.category];
          if (rankDiff !== 0) return rankDiff;
        }
        return b.progress.total - a.progress.total;
      }

      if (statusFilter === "ALL") {
        const rankDiff = categoryRank[a.category] - categoryRank[b.category];
        if (rankDiff !== 0) return rankDiff;
      }
      const timeA = a.targetDate
        ? new Date(a.targetDate).getTime()
        : Number.MAX_SAFE_INTEGER;
      const timeB = b.targetDate
        ? new Date(b.targetDate).getTime()
        : Number.MAX_SAFE_INTEGER;
      return timeA - timeB;
    });
  }, [enrichedProjects, statusFilter, sortMode, searchQuery]);

  const activeProjects = useMemo(
    () =>
      filteredAndSortedProjects.filter((item) => item.category !== "SELESAI"),
    [filteredAndSortedProjects],
  );

  const completedProjects = useMemo(
    () =>
      filteredAndSortedProjects.filter((item) => item.category === "SELESAI"),
    [filteredAndSortedProjects],
  );

  const handleConfirmSelesaikanProject = async () => {
    if (!confirmTarget) return;
    const proj = confirmTarget.raw;

    setCompletingProjectId(proj.id);
    try {
      const res = await selesaikanProjectAction(proj.id);
      setConfirmTarget(null);

      if (!res?.success) {
        setFeedbackModal({
          isOpen: true,
          title: "Gagal Menyelesaikan Project",
          message: res?.error || "Gagal menyelesaikan project.",
        });
        return;
      }

      router.refresh();
      setFeedbackModal({
        isOpen: true,
        title: "Project Telah Selesai",
        message: `Project "${proj.nama}" berhasil ditandai Selesai. Teknisi tanpa project aktif lain berstatus Standby.`,
      });
    } catch {
      setConfirmTarget(null);
      setFeedbackModal({
        isOpen: true,
        title: "Terjadi Kesalahan",
        message: "Terjadi kesalahan saat menyelesaikan project.",
      });
    } finally {
      setCompletingProjectId(null);
    }
  };

  const handleDownloadListPdf = () => {
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: "a4",
    });

    const nowText = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    doc.setFillColor(128, 0, 32);
    doc.rect(0, 0, 297, 26, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.text("ANSELLAPOR — REKAP DATA PROJECT KONSTRUKSI", 14, 12);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Filter: ${statusFilter}  |  Urutan: ${sortMode}  |  Dicetak: ${nowText}`,
      14,
      20,
    );

    const tableRows = filteredAndSortedProjects.map((item, idx) => {
      const quotation = item.raw.quotationNumber || item.raw.qty || "-";
      const statusText =
        item.category === "SELESAI"
          ? `Telah Selesai (${item.statusLabel})`
          : item.statusLabel;

      const rincianText =
        item.progress.modules.length > 0
          ? item.progress.modules
              .map((m) => `${m.label}: ${m.progress}%`)
              .join(" | ")
          : `Elec: ${item.progress.electrical}% | Vent: ${item.progress.ventilasi}% | Cage: ${item.progress.cages}%`;

      return [
        idx + 1,
        item.raw.nama || "-",
        item.raw.lokasi || "-",
        quotation,
        statusText,
        `${item.progress.total}%`,
        rincianText,
        formatDateId(item.targetDate),
        `${item.teknisi.total} Org (${item.teknisi.shortText})`,
      ];
    });

    autoTable(doc, {
      startY: 32,
      head: [
        [
          "No",
          "Nama Project",
          "Lokasi",
          "Quotation",
          "Status",
          "Total",
          "Rincian Modul Aktif",
          "Deadline",
          "Teknisi",
        ],
      ],
      body: tableRows,
      styles: {
        fontSize: 8,
        cellPadding: 2.5,
        textColor: [30, 30, 30],
      },
      headStyles: {
        fillColor: [128, 0, 32],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [250, 245, 246],
      },
      columnStyles: {
        0: { halign: "center", cellWidth: 10 },
        5: { halign: "right", fontStyle: "bold" },
      },
    });

    const safeFilter = statusFilter.toLowerCase();
    doc.save(
      `rekap-project-${safeFilter}-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  const handleDownloadSingleProjectPdf = (item: EnrichedProject) => {
    const proj = item.raw;
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const nowText = new Date().toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const statusText =
      item.category === "SELESAI"
        ? `Telah Selesai (${item.statusLabel})`
        : item.statusLabel;

    doc.setFillColor(128, 0, 32);
    doc.rect(0, 0, 210, 28, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("ANSELLAPOR — LAPORAN DETAIL PROJECT", 14, 12);

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Project: ${proj.nama || "-"}  |  Tanggal Cetak: ${nowText}`,
      14,
      21,
    );

    autoTable(doc, {
      startY: 34,
      head: [["Field Informasi", "Detail Data"]],
      body: [
        ["Nama Project", proj.nama || "-"],
        ["Lokasi", proj.lokasi || "-"],
        ["Nomor Quotation", proj.quotationNumber || proj.qty || "-"],
        ["Status Project", statusText],
        ["Target / Deadline", formatDateId(item.targetDate)],
        [
          "Total Teknisi",
          `${item.teknisi.total} Orang (${item.teknisi.shortText})`,
        ],
        ["Akumulasi Progress", `${item.progress.total}%`],
      ],
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [128, 0, 32], textColor: [255, 255, 255] },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 55 },
      },
    });

    const afterInfoY = (doc as any).lastAutoTable?.finalY || 95;
    const moduleRows =
      item.progress.modules.length > 0
        ? item.progress.modules.map((m) => [m.label, `${m.progress}%`])
        : [
            ["Electrical", `${item.progress.electrical}%`],
            ["Ventilasi", `${item.progress.ventilasi}%`],
            ["Cages", `${item.progress.cages}%`],
          ];

    autoTable(doc, {
      startY: afterInfoY + 8,
      head: [["Kategori / Modul Aktif", "Progress"]],
      body: moduleRows,
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [80, 0, 16], textColor: [255, 255, 255] },
      columnStyles: {
        1: { halign: "right", fontStyle: "bold" },
      },
    });

    const teknisiList = proj.teknisiList ?? [];
    if (teknisiList.length > 0) {
      const afterDivY = (doc as any).lastAutoTable?.finalY || 135;
      autoTable(doc, {
        startY: afterDivY + 8,
        head: [["No", "Nama Teknisi", "Username", "Divisi"]],
        body: teknisiList.map((t: any, idx: number) => [
          idx + 1,
          t.teknisi?.nama || "-",
          t.teknisi?.username ? `@${t.teknisi.username}` : "-",
          t.divisi || "-",
        ]),
        styles: { fontSize: 8.5, cellPadding: 2 },
        headStyles: { fillColor: [128, 0, 32], textColor: [255, 255, 255] },
        columnStyles: { 0: { halign: "center", cellWidth: 12 } },
      });
    }

    // ================= HISTORY LAPORAN PER TEKNISI / DIVISI =================
    const allLaporan = [...(proj.laporanHarian ?? [])];

    const getTime = (d: any) => {
      const dt = new Date(d || 0);
      return Number.isNaN(dt.getTime()) ? 0 : dt.getTime();
    };

    const getDayDiff = (startTime: number, currentTime: number) => {
      if (!startTime || !currentTime) return 1;
      const start = new Date(startTime);
      const curr = new Date(currentTime);
      start.setHours(0, 0, 0, 0);
      curr.setHours(0, 0, 0, 0);
      return (
        Math.max(1, Math.floor((curr.getTime() - start.getTime()) / 86400000)) +
        1
      );
    };

    const laporanByTeknisi = new Map<string, any[]>();
    for (const lap of allLaporan) {
      const key = String(lap.teknisiId || lap.teknisi?.id || "unknown");
      if (!laporanByTeknisi.has(key)) laporanByTeknisi.set(key, []);
      laporanByTeknisi.get(key)!.push(lap);
    }

    const orderedGroups: {
      teknisiNama: string;
      divisiLabel: string;
      username: string;
      items: any[];
    }[] = [];

    for (const t of teknisiList) {
      const key = String(t.teknisiId || t.teknisi?.id || "");
      const items = laporanByTeknisi.get(key) || [];
      if (items.length > 0) {
        orderedGroups.push({
          teknisiNama: t.teknisi?.nama || "-",
          divisiLabel: String(
            t.divisi || t.teknisi?.divisi || "-",
          ).toUpperCase(),
          username: t.teknisi?.username ? `@${t.teknisi.username}` : "-",
          items,
        });
        laporanByTeknisi.delete(key);
      }
    }

    laporanByTeknisi.forEach((items) => {
      const first = items[0];
      orderedGroups.push({
        teknisiNama: first?.teknisi?.nama || "-",
        divisiLabel: String(
          first?.divisi || first?.teknisi?.divisi || "-",
        ).toUpperCase(),
        username: first?.teknisi?.username ? `@${first.teknisi.username}` : "-",
        items,
      });
    });

    let currentY = ((doc as any).lastAutoTable?.finalY || 170) + 10;

    if (orderedGroups.length === 0) {
      autoTable(doc, {
        startY: currentY,
        head: [["NO", "TANGGAL", "HARI KE-", "KETERANGAN"]],
        body: [["-", "-", "-", "Belum ada history laporan pekerjaan."]],
        styles: { fontSize: 8.5, cellPadding: 2.5 },
        headStyles: {
          fillColor: [80, 0, 16],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
      });
    } else {
      orderedGroups.forEach((group, gIdx) => {
        const sortedItems = [...group.items].sort(
          (a: any, b: any) =>
            getTime(a?.tanggalLaporan || a?.createdAt) -
            getTime(b?.tanggalLaporan || b?.createdAt),
        );

        const startDateRaw =
          sortedItems[0]?.tanggalLaporan || sortedItems[0]?.createdAt;
        const startTime = getTime(startDateRaw);

        if (currentY > 245) {
          doc.addPage();
          currentY = 18;
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(128, 0, 32);
        doc.text(
          `${gIdx + 1}. DIVISI ${group.divisiLabel} — ${group.teknisiNama} (${group.username})`,
          14,
          currentY,
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(80, 80, 80);
        doc.text(
          `Mulai Laporan: ${formatDateId(startDateRaw)}   |   Total Laporan: ${sortedItems.length} Hari`,
          14,
          currentY + 5,
        );

        const rows = sortedItems.map((lap: any, idx: number) => {
          const lapTime = getTime(lap?.tanggalLaporan || lap?.createdAt);
          const hariKe = getDayDiff(startTime, lapTime);

          const completedDetails = (lap.detailPekerjaan ?? [])
            .filter((d: any) => d.isCompleted)
            .map(
              (d: any) =>
                d.masterPekerjaan?.namaTugas ||
                d.masterPekerjaan?.nama ||
                d.namaPekerjaan ||
                "Pekerjaan",
            );

          const keterangan =
            completedDetails.length > 0
              ? completedDetails.join(", ")
              : lap.catatanHarian || lap.catatan || lap.keterangan || "-";

          return [
            idx + 1,
            formatDateId(lap.tanggalLaporan || lap.createdAt),
            hariKe,
            keterangan,
          ];
        });

        autoTable(doc, {
          startY: currentY + 8,
          head: [["NO", "TANGGAL", "HARI KE-", "KETERANGAN"]],
          body: rows,
          styles: {
            fontSize: 8.2,
            cellPadding: 2.2,
            textColor: [30, 30, 30],
            valign: "top",
          },
          headStyles: {
            fillColor: [128, 0, 32],
            textColor: [255, 255, 255],
            fontStyle: "bold",
            halign: "center",
          },
          alternateRowStyles: {
            fillColor: [250, 245, 246],
          },
          columnStyles: {
            0: { halign: "center", cellWidth: 10 },
            1: { halign: "center", cellWidth: 26 },
            2: { halign: "center", cellWidth: 18, fontStyle: "bold" },
          },
        });

        currentY = ((doc as any).lastAutoTable?.finalY || currentY + 20) + 12;
      });
    }

    const slug = String(proj.nama || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    doc.save(`project-${slug || "detail"}.pdf`);
  };

  const renderProjectCard = (item: EnrichedProject) => {
    const {
      raw: proj,
      category,
      statusLabel,
      progress,
      teknisi,
      targetDate,
    } = item;

    const isSelesai = category === "SELESAI";
    const isAktif = category === "AKTIF";
    const isFullProgress = progress.total >= 100 || isSelesai;
    const canComplete = isAktif && progress.total === 100;
    const isCompleting = completingProjectId === proj.id;

    const displayedModules =
      progress.modules.length > 0
        ? progress.modules
        : [
            {
              key: "DEFAULT",
              label: "Modul Aktif",
              progress: progress.total,
              isCustom: false,
              baseDivisi: "ELECTRICAL" as const,
            },
          ];

    return (
      <div
        key={proj.id}
        className={`group flex flex-col justify-between gap-5 sm:gap-6 rounded-[24px] sm:rounded-[30px] border p-5 sm:p-6 md:p-7 shadow-sm transition-all hover:-translate-y-[1px] hover:shadow-lg lg:flex-row lg:items-center ${
          isSelesai
            ? "border-emerald-200/90 bg-emerald-50/30"
            : "border-gray-200/80 bg-white"
        }`}
      >
        {/* KOLOM 1 — INFORMASI PROJECT */}
        <div className="min-w-[220px] sm:min-w-[260px] space-y-2 lg:max-w-xs">
          <div className="flex items-center justify-between sm:justify-start gap-2.5 flex-wrap">
            <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-gray-900 transition-colors group-hover:text-[#800020] truncate">
              {proj.nama}
            </h2>

            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 sm:px-3 py-0.5 text-[10px] font-bold shrink-0 ${
                isSelesai
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : isAktif
                    ? "border-emerald-200/60 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              {isSelesai && (
                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
              )}
              {isSelesai ? "Telah Selesai" : statusLabel}
            </span>
          </div>

          <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#800020]" />
            <span className="truncate">{proj.lokasi || "-"}</span>
          </p>

          <p className="text-xs font-medium text-gray-400">
            Quotation:{" "}
            <span className="font-bold text-gray-700">
              {proj.quotationNumber || proj.qty || "-"}
            </span>
          </p>
        </div>

        {/* KOLOM 2 — AKUMULASI PROGRESS (STYLE MENGIKUTI DETAIL) */}
        <div className="flex-1 rounded-[20px] sm:rounded-[24px] border border-gray-200/80 bg-white p-3.5 sm:p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row items-stretch gap-3">
            <div
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shrink-0 ${
                isFullProgress
                  ? "border-emerald-200/80 bg-emerald-50/70"
                  : "border-rose-100 bg-rose-50/60"
              }`}
            >
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-xs ${
                  isFullProgress ? "bg-emerald-600" : "bg-[#800020]"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                  Total Akumulasi
                </span>
                <span
                  className={`text-lg sm:text-xl font-black leading-tight ${
                    isFullProgress ? "text-emerald-700" : "text-[#800020]"
                  }`}
                >
                  {progress.total}%
                </span>
              </div>
            </div>

            <div
              className={`flex-1 grid gap-2.5 ${
                displayedModules.length <= 1
                  ? "grid-cols-1"
                  : displayedModules.length === 2
                    ? "grid-cols-1 sm:grid-cols-2"
                    : "grid-cols-1 sm:grid-cols-3"
              }`}
            >
              {displayedModules.map((mod) => {
                const modDone = mod.progress >= 100 || isSelesai;
                return (
                  <div
                    key={mod.key}
                    className="flex flex-col justify-between rounded-2xl border border-gray-200/75 bg-gray-50/70 px-3.5 py-2.5 min-w-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide text-gray-700 truncate">
                        {mod.label}
                      </span>
                      <span
                        className={`text-xs font-black shrink-0 ${
                          modDone ? "text-emerald-700" : "text-[#800020]"
                        }`}
                      >
                        {mod.progress}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          modDone ? "bg-emerald-600" : "bg-[#800020]"
                        }`}
                        style={{ width: `${Math.min(100, mod.progress)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* KOLOM 3 — DEADLINE & TEKNISI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col min-w-[200px] lg:min-w-[210px] justify-center gap-2.5 sm:gap-3 text-xs text-gray-600">
          <div className="flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-sm">
            <div className="rounded-xl border border-rose-100/60 bg-rose-50 p-2 text-[#800020]">
              <Calendar className="h-3.5 w-3.5" />
            </div>
            <div>
              <span className="block text-[9px] sm:text-[10px] font-bold uppercase leading-tight tracking-wide text-gray-400">
                Deadline
              </span>
              <span className="font-bold text-gray-800 text-[11px] sm:text-xs">
                {formatDateId(targetDate)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-sm">
            <div className="rounded-xl border border-rose-100/60 bg-rose-50 p-2 text-[#800020]">
              <Users className="h-3.5 w-3.5" />
            </div>
            <div>
              <span className="block text-[9px] sm:text-[10px] font-bold uppercase leading-tight tracking-wide text-gray-400">
                Teknisi ({teknisi.total} Orang)
              </span>
              <span className="block max-w-[160px] truncate font-bold text-gray-800 text-[11px] sm:text-xs">
                {teknisi.shortText}
              </span>
            </div>
          </div>
        </div>

        {/* KOLOM 4 — AKSI */}
        <div className="flex shrink-0 items-center justify-end gap-2 pt-2 lg:pt-0 lg:justify-center border-t border-gray-100 lg:border-t-0 flex-wrap">
          {canComplete && (
            <button
              type="button"
              onClick={() => setConfirmTarget(item)}
              disabled={isCompleting}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-300 bg-emerald-600 px-3.5 py-3 text-xs font-extrabold text-white shadow-sm transition-all hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              {isCompleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Selesaikan
            </button>
          )}

          <button
            type="button"
            onClick={() => handleDownloadSingleProjectPdf(item)}
            title="Download PDF Project"
            className="inline-flex items-center justify-center rounded-2xl border border-gray-200 bg-white p-3 text-gray-700 shadow-xs transition-all hover:border-[#800020] hover:bg-rose-50 hover:text-[#800020] cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
          </button>

          <Link
            href={`/admin/project/${proj.id}`}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#800020] to-[#500010] px-4 py-3 text-xs font-bold text-white shadow-md transition-all hover:scale-[1.02] hover:opacity-95 active:scale-[0.98]"
          >
            Detail
            <ArrowUpRight className="h-4 w-4" />
          </Link>

          <DeleteProjectButton projectId={proj.id} projectName={proj.nama} />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* FILTER & SEARCH */}
      <div className="flex flex-col gap-3 rounded-[24px] border border-gray-200/80 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 mr-1">
            <Filter className="h-3.5 w-3.5 text-[#800020]" />
            Status:
          </span>
          {(
            [
              ["ALL", "Semua"],
              ["AKTIF", "Aktif"],
              ["TIDAK_AKTIF", "Tidak Aktif"],
              ["SELESAI", "Selesai"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                statusFilter === key
                  ? "bg-[#800020] text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {label} ({counts[key]})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari project / quotation..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 pl-8 pr-3 py-1.5 text-xs font-medium text-gray-800 outline-none focus:border-[#800020]"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setSortMode((prev) =>
                prev === "PRIORITY_ACTIVE"
                  ? "PROGRESS_DESC"
                  : prev === "PROGRESS_DESC"
                    ? "DEADLINE_ASC"
                    : "PRIORITY_ACTIVE",
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-[#800020]" />
            Urutkan
          </button>

          <button
            type="button"
            onClick={handleDownloadListPdf}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-950 px-3 py-1.5 text-xs font-bold text-white hover:bg-[#800020] cursor-pointer"
          >
            <FileDown className="h-3.5 w-3.5" />
            Rekap PDF
          </button>
        </div>
      </div>

      {/* DAFTAR PROJECT AKTIF / NONAKTIF */}
      <div className="space-y-4">
        {activeProjects.length > 0 ? (
          activeProjects.map(renderProjectCard)
        ) : (
          <div className="rounded-[24px] border border-dashed border-gray-200 bg-white p-10 text-center text-xs font-medium text-gray-400">
            Tidak ada project aktif yang cocok dengan filter.
          </div>
        )}
      </div>

      {/* DAFTAR PROJECT SELESAI */}
      {completedProjects.length > 0 && (
        <div className="space-y-4 pt-2">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 px-1">
            Project Telah Selesai ({completedProjects.length})
          </h3>
          {completedProjects.map(renderProjectCard)}
        </div>
      )}

      {/* MODAL KONFIRMASI SELESAIKAN */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-700 border border-emerald-200">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900">
                    Selesaikan Project?
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Project &ldquo;{confirmTarget.raw.nama}&rdquo; (
                    {confirmTarget.progress.total}% dari{" "}
                    {confirmTarget.progress.modules.length} modul aktif) akan
                    ditandai selesai.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-xl p-1 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded-2xl border border-gray-200 px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmSelesaikanProject}
                disabled={completingProjectId === confirmTarget.raw.id}
                className="rounded-2xl bg-emerald-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                Ya, Selesaikan
              </button>
            </div>
          </div>
        </div>
      )}

      <SuccessModal
        isOpen={feedbackModal.isOpen}
        title={feedbackModal.title}
        message={feedbackModal.message}
        onClose={() => setFeedbackModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
