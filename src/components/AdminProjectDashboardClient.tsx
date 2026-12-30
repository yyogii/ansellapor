"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Building2,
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

const DIVISIONS = ["ELECTRICAL", "VENTILASI", "CAGES"] as const;

type FilterStatus = "ALL" | "AKTIF" | "TIDAK_AKTIF" | "SELESAI";
type SortMode = "PRIORITY_ACTIVE" | "PROGRESS_DESC" | "DEADLINE_ASC";

interface ActiveAssignment {
  projectId: string;
  projectNama: string;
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
  };
  teknisi: TeknisiAssignmentSummary;
  targetDate: any;
}

function normalize(value: unknown) {
  return String(value ?? "")
    .trim()
    .toUpperCase();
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
) {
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

  const getDivisionProgress = (division: string) => {
    const divisionTasks = masterPekerjaan.filter((task: any) => {
      const kategori = normalize(task.kategori);
      const divisi = normalize(task.divisi);

      return kategori.includes(division) || divisi.includes(division);
    });

    const totalMasterCount = divisionTasks.length;

    if (totalMasterCount === 0) {
      return 0;
    }

    const divisionReports = laporanHarian.filter((laporan: any) => {
      const assignment = teknisiList.find(
        (teknisi: any) => teknisi.teknisiId === laporan.teknisiId,
      );

      const teknisiDivision = normalize(assignment?.divisi);

      return teknisiDivision.includes(division);
    });

    const completedTaskIds = new Set<string>();

    divisionReports.forEach((laporan: any) => {
      const details = laporan.detailPekerjaan ?? [];

      details.forEach((detail: any) => {
        if (detail.isCompleted && detail.masterPekerjaanId) {
          completedTaskIds.add(String(detail.masterPekerjaanId));
        }
      });
    });

    const percent = Math.round(
      (completedTaskIds.size / totalMasterCount) * 100,
    );

    return Math.min(percent, 100);
  };

  const progElectrical = getDivisionProgress("ELECTRICAL");
  const progVentilasi = getDivisionProgress("VENTILASI");
  const progCages = getDivisionProgress("CAGES");

  const activeDivisions = DIVISIONS.filter((division) => {
    return masterPekerjaan.some((task: any) => {
      const kategori = normalize(task.kategori);
      const divisi = normalize(task.divisi);

      return kategori.includes(division) || divisi.includes(division);
    });
  });

  const progressMap: Record<string, number> = {
    ELECTRICAL: progElectrical,
    VENTILASI: progVentilasi,
    CAGES: progCages,
  };

  const totalAkumulasi =
    activeDivisions.length > 0
      ? Math.round(
          activeDivisions.reduce(
            (total, division) => total + progressMap[division],
            0,
          ) / activeDivisions.length,
        )
      : 0;

  return {
    electrical: progElectrical,
    ventilasi: progVentilasi,
    cages: progCages,
    total: Math.min(totalAkumulasi, 100),
  };
}

function formatDateId(dateInput: unknown) {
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

  return {
    total: teknisiList.length,
    electrical: countElectrical,
    ventilasi: countVentilasi,
    cages: countCages,
    shortText: `${countElectrical} Elec | ${countVentilasi} Vent | ${countCages} Cage`,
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
      const teknisi = getTeknisiSummary(proj, activeAssignmentsByTeknisi);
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

  const counts = useMemo(() => {
    return {
      ALL: enrichedProjects.length,
      AKTIF: enrichedProjects.filter((p) => p.category === "AKTIF").length,
      TIDAK_AKTIF: enrichedProjects.filter((p) => p.category === "TIDAK_AKTIF")
        .length,
      SELESAI: enrichedProjects.filter((p) => p.category === "SELESAI").length,
    };
  }, [enrichedProjects]);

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

      return [
        idx + 1,
        item.raw.nama || "-",
        item.raw.lokasi || "-",
        quotation,
        statusText,
        `${item.progress.total}%`,
        `Elec: ${item.progress.electrical}% | Vent: ${item.progress.ventilasi}% | Cage: ${item.progress.cages}%`,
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
          "Rincian Divisi",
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
          `${item.teknisi.total} Orang (${item.teknisi.electrical} Electrical, ${item.teknisi.ventilasi} Ventilasi, ${item.teknisi.cages} Cages)`,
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
    autoTable(doc, {
      startY: afterInfoY + 8,
      head: [["Divisi", "Progress"]],
      body: [
        ["Electrical", `${item.progress.electrical}%`],
        ["Ventilasi", `${item.progress.ventilasi}%`],
        ["Cages", `${item.progress.cages}%`],
      ],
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

    // ================= HISTORY LAPORAN PER TEKNISI / DIVISI (MODEL EXCEL) =================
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
      const diffMs = curr.getTime() - start.getTime();
      return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1);
    };

    const laporanByTeknisi = new Map<string, any[]>();
    allLaporan.forEach((lap: any) => {
      const key = String(lap.teknisiId || lap.teknisi?.id || "unknown");
      if (!laporanByTeknisi.has(key)) {
        laporanByTeknisi.set(key, []);
      }
      laporanByTeknisi.get(key)!.push(lap);
    });

    const orderedGroups: {
      teknisiNama: string;
      divisiLabel: string;
      username: string;
      items: any[];
    }[] = [];

    teknisiList.forEach((t: any) => {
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
    });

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

          const pekerjaanText =
            completedDetails.length > 0
              ? completedDetails.join(", ")
              : lap.catatan || lap.catatanLaporan || lap.keterangan || "-";

          return [
            idx + 1,
            formatDateId(lap.tanggalLaporan || lap.createdAt),
            hariKe,
            pekerjaanText,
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

        {/* KOLOM 2 — AKUMULASI PROGRESS */}
        <div className="flex-1 rounded-[20px] sm:rounded-[24px] border border-gray-100 bg-gray-50/70 p-3.5 sm:p-4">
          <div className="space-y-2.5 sm:space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-gray-500">
                Akumulasi Progress
              </span>
              <span
                className={`text-xs font-black ${
                  isFullProgress ? "text-emerald-700" : "text-[#800020]"
                }`}
              >
                {progress.total}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-200/80">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isFullProgress
                    ? "bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500"
                    : "bg-gradient-to-r from-[#800020] via-[#950025] to-[#b00030]"
                }`}
                style={{ width: `${progress.total}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-gray-200/60 pt-2.5 sm:pt-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] sm:text-[10px] font-medium text-gray-400">
                    Electrical
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-black text-gray-800">
                    {progress.electrical}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full rounded-full ${
                      progress.electrical >= 100
                        ? "bg-emerald-500"
                        : "bg-[#800020]"
                    }`}
                    style={{ width: `${progress.electrical}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] sm:text-[10px] font-medium text-gray-400">
                    Ventilasi
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-black text-gray-800">
                    {progress.ventilasi}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full rounded-full ${
                      progress.ventilasi >= 100
                        ? "bg-emerald-500"
                        : "bg-[#E11D48]"
                    }`}
                    style={{ width: `${progress.ventilasi}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[9px] sm:text-[10px] font-medium text-gray-400">
                    Cages
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-black text-gray-800">
                    {progress.cages}%
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full rounded-full ${
                      progress.cages >= 100 ? "bg-emerald-500" : "bg-[#F59E0B]"
                    }`}
                    style={{ width: `${progress.cages}%` }}
                  />
                </div>
              </div>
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

  const filterTabs: { key: FilterStatus; label: string; count: number }[] = [
    { key: "ALL", label: "Semua", count: counts.ALL },
    { key: "AKTIF", label: "Aktif", count: counts.AKTIF },
    { key: "TIDAK_AKTIF", label: "Tidak Aktif", count: counts.TIDAK_AKTIF },
    { key: "SELESAI", label: "Selesai", count: counts.SELESAI },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* ================= SORTLIST, PENCARIAN & DOWNLOAD PDF ================= */}
      <div className="rounded-[24px] sm:rounded-[30px] border border-gray-200/80 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-gray-600 mr-1">
              <Filter className="h-3.5 w-3.5 text-[#800020]" />
              Sortlist:
            </span>

            {filterTabs.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? "bg-[#800020] text-white border-[#800020] shadow-sm"
                      : "bg-gray-50 text-gray-700 border-gray-200/80 hover:bg-gray-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-gray-600 border border-gray-200"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Urutan Project"
                className="w-full sm:w-auto appearance-none rounded-2xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-xs font-bold text-gray-800 focus:border-[#800020] focus:bg-white focus:outline-none cursor-pointer"
              >
                <option value="PRIORITY_ACTIVE">
                  Urutan: Aktif di Atas, Selesai di Bawah
                </option>
                <option value="PROGRESS_DESC">
                  Urutan: Progress Tertinggi
                </option>
                <option value="DEADLINE_ASC">Urutan: Deadline Terdekat</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleDownloadListPdf}
              disabled={filteredAndSortedProjects.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#800020]/20 bg-rose-50 px-4 py-2 text-xs font-extrabold text-[#800020] transition-all hover:bg-[#800020] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <FileDown className="h-4 w-4" />
              Download PDF ({filteredAndSortedProjects.length})
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama project, lokasi, atau nomor quotation..."
            className="w-full rounded-2xl border border-gray-200 bg-gray-50/70 py-2.5 pl-10 pr-4 text-xs font-medium text-gray-800 placeholder-gray-400 focus:border-[#800020] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#800020]/15"
          />
        </div>
      </div>

      {/* ================= DAFTAR PROJECT ================= */}
      {filteredAndSortedProjects.length === 0 ? (
        <div className="space-y-3 rounded-[24px] sm:rounded-[30px] border border-dashed border-gray-300 bg-white p-12 sm:p-16 text-center shadow-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-100 bg-rose-50 text-[#800020]">
            <Building2 className="h-8 w-8" />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-bold text-gray-900">
              Tidak ada project yang cocok
            </h3>
            <p className="text-xs font-medium text-gray-500">
              Coba ubah filter sortlist atau kata kunci pencarian.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {activeProjects.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:gap-5">
              {activeProjects.map((item) => renderProjectCard(item))}
            </div>
          )}

          {completedProjects.length > 0 && (
            <section className="space-y-4 pt-6 border-t border-emerald-200/80">
              <div className="flex items-center justify-between gap-3 px-1 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                      Project Telah Selesai
                    </h3>
                    <p className="text-xs text-slate-500">
                      Status project sudah selesai dan diposisikan di bagian
                      paling bawah.
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
                  {completedProjects.length} Project Selesai
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:gap-5">
                {completedProjects.map((item) => renderProjectCard(item))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ================= POP-UP KONFIRMASI SELESAIKAN PROJECT ================= */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-gray-100 bg-white p-6 sm:p-7 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-gray-900">
                    Konfirmasi Penyelesaian Project
                  </h3>
                  <p className="text-[11px] font-medium text-gray-500">
                    Progress akumulasi sudah 100%
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={!!completingProjectId}
                className="rounded-xl bg-gray-50 p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition cursor-pointer disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4 text-xs space-y-2">
              <p className="text-gray-700 leading-relaxed font-medium">
                Tandai project{" "}
                <strong className="font-black text-gray-900">
                  &quot;{confirmTarget.raw.nama}&quot;
                </strong>{" "}
                sebagai <strong className="text-emerald-700">Selesai</strong>?
              </p>
              <p className="text-[11px] text-gray-500 leading-relaxed">
                Teknisi yang tidak memiliki assignment di project aktif lain
                akan otomatis berstatus{" "}
                <strong className="text-gray-700">Standby</strong>.
              </p>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={!!completingProjectId}
                className="w-1/2 rounded-2xl bg-gray-100 py-3 text-xs font-black text-gray-800 hover:bg-gray-200 transition cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmSelesaikanProject}
                disabled={!!completingProjectId}
                className="w-1/2 inline-flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-600 py-3 text-xs font-black text-white shadow-md hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
              >
                {completingProjectId ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CheckCheck className="h-4 w-4" />
                    Ya, Selesaikan
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= POP-UP HASIL AKSI ================= */}
      <SuccessModal
        isOpen={feedbackModal.isOpen}
        onClose={() => setFeedbackModal((prev) => ({ ...prev, isOpen: false }))}
        title={feedbackModal.title}
        message={feedbackModal.message}
        buttonText="Oke, Mengerti"
      />
    </div>
  );
}
