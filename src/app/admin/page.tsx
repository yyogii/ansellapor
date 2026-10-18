import { db } from "@/lib/db";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  FolderKanban,
  MapPin,
  TrendingUp,
  UserCheck,
  Users,
  ChevronDown,
  BriefcaseBusiness,
  ClipboardList,
  Wrench,
  Plus,
} from "lucide-react";

/* =========================================================
   CONSTANT
========================================================= */

const COLORS = [
  "#8B0025",
  "#E11D48",
  "#F59E0B",
  "#2563EB",
  "#10B981",
  "#7C3AED",
  "#0891B2",
  "#64748B",
];

const RANGE_OPTIONS = [
  { value: "7", label: "1 Minggu" },
  { value: "30", label: "1 Bulan" },
  { value: "90", label: "3 Bulan" },
  { value: "180", label: "6 Bulan" },
];

const DIVISIONS = ["Electrical", "Cages", "Ventilasi"] as const;

/* =========================================================
   HELPER
========================================================= */

function normalize(value: unknown) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function getReportDate(item: any): Date | null {
  const raw =
    item?.tanggalLaporan ?? item?.tanggal ?? item?.createdAt ?? item?.updatedAt;

  if (!raw) return null;

  const date = new Date(raw);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatShortDate(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/* =========================================================
   PROGRESS DIVISI PROJECT
========================================================= */

function getPanelProgress(project: any, panelName: string, until?: Date) {
  const masterPekerjaan = project.masterPekerjaan ?? [];
  const laporanHarian = project.laporanHarian ?? [];
  const teknisiList = project.teknisiList ?? [];

  const panelMasterPekerjaan = masterPekerjaan.filter((mp: any) =>
    normalize(mp.kategori).includes(normalize(panelName)),
  );

  const totalMasterCount = panelMasterPekerjaan.length;

  if (totalMasterCount === 0) {
    return 0;
  }

  const panelMasterIds = new Set(
    panelMasterPekerjaan.map((item: any) => String(item.id)),
  );

  const panelReports = laporanHarian.filter((lap: any) => {
    const reportDate = getReportDate(lap);

    if (!reportDate) return false;

    if (until && reportDate.getTime() > until.getTime()) {
      return false;
    }

    const techAssignment = teknisiList.find(
      (t: any) => t.teknisiId === lap.teknisiId,
    );

    const divisiTech = techAssignment?.divisi || "";

    return normalize(divisiTech).includes(normalize(panelName));
  });

  const completedTaskIds = new Set<string>();

  panelReports.forEach((lap: any) => {
    const detailPekerjaan = lap.detailPekerjaan ?? [];

    detailPekerjaan.forEach((det: any) => {
      if (
        det.isCompleted &&
        det.masterPekerjaanId &&
        panelMasterIds.has(String(det.masterPekerjaanId))
      ) {
        completedTaskIds.add(String(det.masterPekerjaanId));
      }
    });
  });

  const percent = Math.round((completedTaskIds.size / totalMasterCount) * 100);

  return Math.min(percent, 100);
}

/* =========================================================
   AKUMULASI PROJECT
========================================================= */

function progressOfProject(project: any, until?: Date) {
  const panelProgress = DIVISIONS.map((division) =>
    getPanelProgress(project, division, until),
  );

  return Math.round(
    panelProgress.reduce((sum, value) => sum + value, 0) / DIVISIONS.length,
  );
}

/* =========================================================
   TREND
========================================================= */

function buildProgressTrend(projects: any[], days: number) {
  const today = new Date();

  today.setHours(23, 59, 59, 999);

  const dates: Date[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);

    date.setDate(today.getDate() - i);

    date.setHours(23, 59, 59, 999);

    dates.push(date);
  }

  return dates.map((date) => ({
    date,
    label: formatShortDate(date),

    projects: projects.map((project) => ({
      id: project.id,
      name: project.nama,
      value: progressOfProject(project, date),
    })),
  }));
}

/* =========================================================
   LINE CHART
========================================================= */

function TrendChart({
  trend,
  projects,
}: {
  trend: ReturnType<typeof buildProgressTrend>;
  projects: any[];
}) {
  const width = 900;
  const height = 320;

  const padLeft = 50;
  const padRight = 20;
  const padTop = 25;
  const padBottom = 45;

  const chartWidth = width - padLeft - padRight;

  const chartHeight = height - padTop - padBottom;

  const pointX = (index: number) => {
    if (trend.length <= 1) {
      return padLeft + chartWidth / 2;
    }

    return padLeft + (index / (trend.length - 1)) * chartWidth;
  };

  const pointY = (value: number) => {
    const safe = Math.max(0, Math.min(100, value));

    return padTop + chartHeight - (safe / 100) * chartHeight;
  };

  const visibleLabels =
    trend.length <= 8
      ? trend
      : trend.filter(
          (_, index) =>
            index % Math.ceil(trend.length / 8) === 0 ||
            index === trend.length - 1,
        );

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[760px] w-full">
        {[0, 25, 50, 75, 100].map((value) => (
          <g key={value}>
            <line
              x1={padLeft}
              y1={pointY(value)}
              x2={width - padRight}
              y2={pointY(value)}
              stroke="#E2E8F0"
              strokeWidth="1"
              strokeDasharray={value === 0 ? "0" : "5 6"}
            />

            <text
              x={padLeft - 10}
              y={pointY(value) + 4}
              textAnchor="end"
              fontSize="10"
              fontWeight="600"
              fill="#94A3B8"
            >
              {value}%
            </text>
          </g>
        ))}

        {visibleLabels.map((item) => {
          const index = trend.findIndex(
            (x) => x.date.getTime() === item.date.getTime(),
          );

          return (
            <text
              key={`${item.label}-${index}`}
              x={pointX(index)}
              y={height - 15}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#94A3B8"
            >
              {item.label}
            </text>
          );
        })}

        {projects.map((project, projectIndex) => {
          const values = trend.map(
            (day) => day.projects.find((p) => p.id === project.id)?.value ?? 0,
          );

          const points = values
            .map((value, index) => `${pointX(index)},${pointY(value)}`)
            .join(" ");

          const color = COLORS[projectIndex % COLORS.length];

          return (
            <g key={project.id}>
              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="7"
                strokeOpacity="0.06"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              <polyline
                points={points}
                fill="none"
                stroke={color}
                strokeWidth="2.8"
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {values.map((value, index) => (
                <circle
                  key={`${project.id}-${index}`}
                  cx={pointX(index)}
                  cy={pointY(value)}
                  r="3.5"
                  fill="white"
                  stroke={color}
                  strokeWidth="2"
                >
                  <title>
                    {`${project.nama} — ${trend[index].label}: ${value}%`}
                  </title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* =========================================================
   DONUT CHART
========================================================= */

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angle: number,
) {
  const radians = ((angle - 90) * Math.PI) / 180;

  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  };
}

function donutPath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
) {
  const start = polarToCartesian(cx, cy, radius, endAngle);

  const end = polarToCartesian(cx, cy, radius, startAngle);

  const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    `M ${start.x} ${start.y}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
  ].join(" ");
}

function DonutChart({
  data,
  total,
  centerLabel,
  size = 150,
}: {
  data: {
    label: string;
    value: number;
    color?: string;
  }[];
  total: number;
  centerLabel: string;
  size?: number;
}) {
  const radius = 54;
  const safeTotal = total || 1;

  let currentAngle = 0;

  return (
    <div className="flex items-center gap-6">
      <div
        className="relative shrink-0"
        style={{
          width: size,
          height: size,
        }}
      >
        <svg viewBox="0 0 160 160" className="h-full w-full">
          <circle
            cx="80"
            cy="80"
            r={radius}
            fill="none"
            stroke="#F1F5F9"
            strokeWidth="18"
          />

          {data.map((item, index) => {
            const sweep = (item.value / safeTotal) * 360;

            const start = currentAngle;

            const end = currentAngle + sweep;

            currentAngle = end;

            if (item.value <= 0) {
              return null;
            }

            return (
              <path
                key={`${item.label}-${index}`}
                d={donutPath(80, 80, radius, start, end)}
                fill="none"
                stroke={item.color ?? COLORS[index % COLORS.length]}
                strokeWidth="18"
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-black text-slate-900">{total}</span>

          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        {data.map((item, index) => (
          <div
            key={`${item.label}-${index}`}
            className="flex items-center justify-between gap-3 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: item.color ?? COLORS[index % COLORS.length],
                }}
              />

              <span className="truncate font-medium text-slate-600">
                {item.label}
              </span>
            </div>

            <span className="font-black text-slate-900">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* =========================================================
   SECTION CARD
========================================================= */

function SectionCard({
  title,
  description,
  icon,
  children,
  className = "",
}: {
  title: string;
  description?: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.045)] ${className}`}
    >
      <div className="flex items-start gap-3 border-b border-slate-100 px-6 py-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-[#8B0025] ring-1 ring-rose-100">
          {icon}
        </div>

        <div>
          <h2 className="text-sm font-black text-slate-900">{title}</h2>

          {description && (
            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="p-6">{children}</div>
    </section>
  );
}

/* =========================================================
   EMPTY
========================================================= */

function Empty({ text }: { text: string }) {
  return (
    <div className="flex min-h-[120px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 text-center text-xs font-medium text-slate-400">
      {text}
    </div>
  );
}

/* =========================================================
   MAIN
========================================================= */

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{
    range?: string;
  }>;
}) {
  const params = (await searchParams) ?? {};

  const range = ["7", "30", "90", "180"].includes(params.range ?? "")
    ? Number(params.range)
    : 30;

  /* =====================================================
     DATABASE
  ===================================================== */

  const [
    allTeknisi,
    projectTechnicians,
    allProjects,
    allLaporanKendala,
    allLaporanBarang,
  ] = await Promise.all([
    db.user.findMany({
      where: {
        role: "TEKNISI",
      },
      include: {
        projectAssignments: {
          include: {
            project: true,
          },
        },
      },
    }),

    db.projectTechnician.findMany({
      include: {
        project: true,
        teknisi: true,
      },
    }),

    db.project.findMany({
      include: {
        teknisiList: {
          include: {
            teknisi: true,
          },
        },

        masterPekerjaan: true,

        laporanHarian: {
          include: {
            teknisi: true,

            detailPekerjaan: {
              include: {
                masterPekerjaan: true,
              },
            },
          },

          orderBy: {
            tanggalLaporan: "asc",
          },
        },
      },

      orderBy: {
        createdAt: "desc",
      },
    }),

    db.laporanKendala.findMany({
      include: {
        project: true,
        teknisi: true,
      },

      orderBy: {
        tanggalLaporan: "desc",
      },
    }),

    db.laporanBarang.findMany({
      include: {
        project: true,
        teknisi: true,
      },

      orderBy: {
        tanggalPengajuan: "desc",
      },
    }),
  ]);

  /* =====================================================
     PROJECT STATUS
  ===================================================== */

  const projectsAktif = allProjects.filter(
    (project) => normalize(project.status) === "aktif",
  );

  const projectsTerjadwal = allProjects.filter((project) =>
    ["terjadwal", "pending"].includes(normalize(project.status)),
  );

  /* =====================================================
     TREND PROJECT
  ===================================================== */

  const projectsForTrend = allProjects.filter(
    (project: any) => (project.laporanHarian ?? []).length > 0,
  );

  const trend = buildProgressTrend(projectsForTrend, range);

  /* =====================================================
     KPI
  ===================================================== */

  const totalProjectAktif = projectsAktif.length;

  const totalProjectTerjadwal = projectsTerjadwal.length;

  const totalTeknisi = allTeknisi.length;

  const totalLaporan = allProjects.reduce(
    (sum, project: any) => sum + (project.laporanHarian ?? []).length,
    0,
  );

  const totalKendala = allLaporanKendala.length;

  const totalBarang = allLaporanBarang.length;

  const totalKendalaOpen = allLaporanKendala.filter(
    (item: any) => normalize(item.status) !== "resolved",
  ).length;

  const totalBarangKurang = allLaporanBarang.filter(
    (item: any) => normalize(item.status) === "kurang",
  ).length;

  /* =====================================================
     TEKNISI AKTIF
  ===================================================== */

  const activeTechnicianIds = new Set(
    projectTechnicians
      .filter((item: any) => normalize(item.project?.status) === "aktif")
      .map((item: any) => item.teknisiId),
  );

  const totalTeknisiAktif = allTeknisi.filter((item: any) =>
    activeTechnicianIds.has(item.id),
  ).length;

  const totalTeknisiStandby = Math.max(totalTeknisi - totalTeknisiAktif, 0);

  /* =====================================================
     TEKNISI DIVISI
  ===================================================== */

  const divisionKeys = ["ELECTRICAL", "VENTILASI", "CAGES"];

  const divisionLabels: Record<string, string> = {
    ELECTRICAL: "Electrical",
    VENTILASI: "Ventilasi",
    CAGES: "Cages",
  };

  const technicianDivisionData = divisionKeys.map((key, index) => ({
    label: divisionLabels[key],
    value: allTeknisi.filter(
      (item: any) => normalize(item.divisi).toUpperCase() === key,
    ).length,
    color: COLORS[index % COLORS.length],
  }));

  /* =====================================================
     JABATAN
  ===================================================== */

  const positionOrder = [
    "teknisi masa percobaan",
    "teknisi",
    "teknisi muda",
    "teknisi senior",
    "supervisor",
  ];

  const positionLabel: Record<string, string> = {
    "teknisi masa percobaan": "Masa Percobaan",

    teknisi: "Teknisi",

    "teknisi muda": "Teknisi Muda",

    "teknisi senior": "Teknisi Senior",

    supervisor: "Supervisor",
  };

  const positionData = positionOrder.map((key, index) => ({
    label: positionLabel[key],

    value: allTeknisi.filter(
      (item: any) => normalize(item.jabatan ?? item.level ?? "teknisi") === key,
    ).length,

    color: COLORS[(index + 2) % COLORS.length],
  }));

  /* =====================================================
     LOKASI
  ===================================================== */

  const locationCount: Record<string, number> = {};

  allProjects.forEach((project: any) => {
    const location = project.lokasi || "Tidak diketahui";

    locationCount[location] = (locationCount[location] || 0) + 1;
  });

  const sortedLocations = Object.entries(locationCount).sort(
    (a, b) => b[1] - a[1],
  );

  const locationTop = sortedLocations.slice(0, 5);

  const locationOther = sortedLocations
    .slice(5)
    .reduce((sum, [, value]) => sum + value, 0);

  const locationData = [
    ...locationTop.map(([label, value], index) => ({
      label,
      value,
      color: COLORS[(index + 3) % COLORS.length],
    })),

    ...(locationOther > 0
      ? [
          {
            label: "Lainnya",
            value: locationOther,
            color: "#94A3B8",
          },
        ]
      : []),
  ];

  /* =====================================================
     PRODUKTIVITAS TEKNISI
  ===================================================== */

  const productivityMap = new Map<string, number>();

  allTeknisi.forEach((teknisi: any) => {
    productivityMap.set(teknisi.id, 0);
  });

  allProjects.forEach((project: any) => {
    (project.laporanHarian ?? []).forEach((laporan: any) => {
      if (!laporan.teknisiId) {
        return;
      }

      const completed = (laporan.detailPekerjaan ?? []).filter(
        (detail: any) => detail.isCompleted,
      ).length;

      productivityMap.set(
        laporan.teknisiId,
        (productivityMap.get(laporan.teknisiId) ?? 0) + completed,
      );
    });
  });

  /* =====================================================
     PROJECT AKTIF TEKNISI
  ===================================================== */

  const activeProjectsByTechnician = new Map<string, string[]>();

  projectTechnicians.forEach((assignment: any) => {
    if (normalize(assignment.project?.status) !== "aktif") {
      return;
    }

    if (!activeProjectsByTechnician.has(assignment.teknisiId)) {
      activeProjectsByTechnician.set(assignment.teknisiId, []);
    }

    const list = activeProjectsByTechnician.get(assignment.teknisiId)!;

    const projectName = assignment.project?.nama || "Project";

    if (!list.includes(projectName)) {
      list.push(projectName);
    }
  });

  const productivity = allTeknisi
    .map((teknisi: any) => ({
      id: teknisi.id,

      name: teknisi.nama || "Tanpa Nama",

      division: teknisi.divisi || "-",

      completed: productivityMap.get(teknisi.id) ?? 0,

      activeProjects: activeProjectsByTechnician.get(teknisi.id) ?? [],
    }))
    .sort((a, b) => b.completed - a.completed);

  const maxProductivity = Math.max(
    ...productivity.map((item) => item.completed),
    1,
  );

  /* =====================================================
     KENDALA
  ===================================================== */

  const issueCount: Record<string, number> = {};

  allLaporanKendala.forEach((item: any) => {
    const label = item.catatanKendala?.trim() || "Kendala umum";

    issueCount[label] = (issueCount[label] || 0) + 1;
  });

  const topIssues = Object.entries(issueCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const maxIssue = Math.max(...topIssues.map((item) => item[1]), 1);

  /* =====================================================
     BARANG
  ===================================================== */

  const materialCount: Record<string, number> = {};

  allLaporanBarang.forEach((item: any) => {
    const label = item.namaBarang?.trim() || "Material";

    materialCount[label] =
      (materialCount[label] || 0) + Number(item.jumlah || 0);
  });

  const topMaterials = Object.entries(materialCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const maxMaterial = Math.max(...topMaterials.map((item) => item[1]), 1);

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <div className="min-h-screen space-y-6 bg-[#F7F8FA] pb-12 text-slate-900">
      {/* =================================================
          HERO ADMIN
      ================================================= */}

      <section className="group relative min-h-[285px] overflow-hidden rounded-[30px] bg-gradient-to-br from-[#430014] via-[#850025] to-[#250009] px-7 py-7 text-white shadow-[0_20px_55px_rgba(91,0,30,0.22)] sm:px-9 lg:min-h-[300px]">
        {/* GLOW */}

        <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-rose-400/20 blur-[80px]" />

        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-fuchsia-400/10 blur-[90px]" />

        {/* DECORATION */}

        <div className="pointer-events-none absolute right-[28%] top-10 h-2 w-2 rounded-full bg-white/40 shadow-[0_0_25px_white]" />

        <div className="pointer-events-none absolute right-[24%] bottom-12 h-1.5 w-1.5 rounded-full bg-rose-200/50" />

        <div className="relative z-10 max-w-[62%] lg:max-w-[55%]">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-rose-100 backdrop-blur-md">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.9)]" />
            Administrator Portal
          </div>

          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            Selamat Datang,
            <br />
            <span className="text-rose-100">Administrator</span>
          </h1>

          <p className="mt-3 max-w-xl text-xs leading-6 text-rose-100/75 sm:text-sm">
            Pantau project, teknisi, laporan pekerjaan, kendala, dan kebutuhan
            material melalui satu dashboard terintegrasi.
          </p>

          <div className="mt-6 flex flex-wrap gap-2.5">
            <Link
              href="/admin/project/tambah"
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-[11px] font-black text-[#800020] shadow-lg transition-all duration-300 hover:-translate-y-1 hover:bg-rose-50 hover:shadow-xl"
            >
              <Plus className="h-4 w-4" />
              Tambah Project
            </Link>

            <Link
              href="/admin/teknisi"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-2.5 text-[11px] font-black text-white backdrop-blur transition-all duration-300 hover:-translate-y-1 hover:bg-white/15"
            >
              <Users className="h-4 w-4" />
              Kelola Teknisi
            </Link>
          </div>
        </div>

        {/* ==============================================
            AYAM ADMIN
        ============================================== */}
        <div className="absolute bottom-[-48px] right-[-20px] z-10 hidden w-[330px] lg:block xl:w-[395px]">
          {/* Glow mascot */}
          <div className="ansell-mascot-glow absolute left-1/2 top-[45%] h-[230px] w-[230px] -translate-x-1/2 rounded-full bg-red-300/20 blur-3xl" />

          {/* Ground shadow */}
          <div className="absolute inset-x-10 bottom-6 h-12 rounded-full bg-black/30 blur-2xl" />

          {/* Mascot Admin */}
          <img
            src="/ayam-admin.png"
            alt="Maskot Administrator ANSELLAPOR"
            className="ansell-mascot relative w-full origin-bottom object-contain drop-shadow-[0_25px_30px_rgba(0,0,0,0.35)] transition-transform duration-700 ease-out group-hover:scale-[1.035] group-hover:-rotate-1"
          />
        </div>

        {/* SMALL FLOATING CARD */}

        <div className="absolute bottom-7 right-[23%] hidden rounded-2xl border border-white/15 bg-black/15 px-3 py-2 backdrop-blur-xl lg:block">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10">
              <Activity className="h-3.5 w-3.5 text-rose-100" />
            </div>

            <div>
              <p className="text-[8px] font-bold uppercase tracking-wider text-rose-100/50">
                System Status
              </p>

              <p className="text-[10px] font-black text-white">Operational</p>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================
          KPI
      ================================================= */}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          {
            label: "Project Aktif",
            value: totalProjectAktif,
            note: "Sedang berjalan",
            icon: Building2,
            href: "/admin/project",
            color: "bg-rose-50 text-[#8B0025] ring-rose-100",
          },

          {
            label: "Total Teknisi",
            value: totalTeknisi,
            note: `${totalTeknisiAktif} aktif • ${totalTeknisiStandby} standby`,
            icon: Users,
            href: "/admin/teknisi",
            color: "bg-emerald-50 text-emerald-600 ring-emerald-100",
          },

          {
            label: "Total Laporan",
            value: totalLaporan,
            note: "Laporan harian masuk",
            icon: ClipboardList,
            href: "/admin/project",
            color: "bg-blue-50 text-blue-600 ring-blue-100",
          },

          {
            label: "Kendala",
            value: totalKendala,
            note: `${totalKendalaOpen} masih open`,
            icon: AlertTriangle,
            href: "/admin/laporan",
            color: "bg-amber-50 text-amber-600 ring-amber-100",
          },

          {
            label: "Barang Kurang",
            value: totalBarang,
            note: `${totalBarangKurang} berstatus kurang`,
            icon: Boxes,
            href: "/admin/barang",
            color: "bg-violet-50 text-violet-600 ring-violet-100",
          },
        ].map((card) => {
          const Icon = card.icon;

          return (
            <Link
              key={card.label}
              href={card.href}
              className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_8px_25px_rgba(15,23,42,0.035)] transition-all duration-300 hover:-translate-y-1 hover:border-rose-100 hover:shadow-[0_18px_35px_rgba(15,23,42,0.08)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">
                    {card.label}
                  </p>

                  <p className="mt-2 text-3xl font-black tracking-tight text-slate-900">
                    {card.value}
                  </p>
                </div>

                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3 ${card.color}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-[10px] font-semibold text-slate-500">
                  {card.note}
                </span>

                <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-[#8B0025]" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* =================================================
          TREND + DIVISI
      ================================================= */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_1fr]">
        <SectionCard
          title="Tren Progress Project"
          description="Perubahan akumulasi progress berdasarkan laporan pekerjaan harian."
          icon={<TrendingUp className="h-5 w-5" />}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <Clock3 className="h-3.5 w-3.5" />

              <span>
                Periode{" "}
                {
                  RANGE_OPTIONS.find((item) => item.value === String(range))
                    ?.label
                }
              </span>

              <span className="hidden sm:inline">
                • Progress akumulasi project
              </span>
            </div>

            <div className="flex rounded-xl bg-slate-100 p-1">
              {RANGE_OPTIONS.map((option) => (
                <Link
                  key={option.value}
                  href={`?range=${option.value}`}
                  className={`rounded-lg px-2.5 py-1.5 text-[9px] font-black transition ${
                    String(range) === option.value
                      ? "bg-[#800020] text-white shadow-sm"
                      : "text-slate-500 hover:bg-white hover:text-slate-800"
                  }`}
                >
                  {option.label}
                </Link>
              ))}
            </div>
          </div>

          {projectsForTrend.length > 0 ? (
            <>
              <TrendChart trend={trend} projects={projectsForTrend} />

              <div className="mt-4 flex max-h-20 flex-wrap gap-x-5 gap-y-2 overflow-y-auto border-t border-slate-100 pt-4">
                {projectsForTrend.map((project, index) => (
                  <div
                    key={project.id}
                    className="flex items-center gap-2 text-[10px] font-semibold text-slate-600"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        background: COLORS[index % COLORS.length],
                      }}
                    />

                    <span className="max-w-[180px] truncate">
                      {project.nama}
                    </span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Empty text="Belum ada laporan pekerjaan yang dapat digunakan untuk membuat grafik progress." />
          )}
        </SectionCard>

        <SectionCard
          title="Teknisi per Divisi"
          description="Distribusi teknisi berdasarkan divisi pekerjaan."
          icon={<Users className="h-5 w-5" />}
        >
          <DonutChart
            data={technicianDivisionData}
            total={totalTeknisi}
            centerLabel="Teknisi"
          />
        </SectionCard>
      </div>

      {/* =================================================
          JABATAN / STATUS / LOKASI
      ================================================= */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard
          title="Teknisi per Jabatan"
          description="Komposisi tim berdasarkan jenjang jabatan."
          icon={<BriefcaseBusiness className="h-5 w-5" />}
        >
          <DonutChart
            data={positionData}
            total={totalTeknisi}
            centerLabel="Orang"
            size={145}
          />
        </SectionCard>

        <SectionCard
          title="Aktif & Standby"
          description="Kondisi penugasan teknisi saat ini."
          icon={<UserCheck className="h-5 w-5" />}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 transition hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />

                <span className="text-[9px] font-black text-emerald-700">
                  AKTIF
                </span>
              </div>

              <p className="mt-3 text-2xl font-black text-slate-900">
                {totalTeknisiAktif}
              </p>

              <p className="text-[10px] font-semibold text-slate-500">
                Sedang bertugas
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />

                <span className="text-[9px] font-black text-slate-500">
                  STANDBY
                </span>
              </div>

              <p className="mt-3 text-2xl font-black text-slate-900">
                {totalTeknisiStandby}
              </p>

              <p className="text-[10px] font-semibold text-slate-500">
                Belum ditugaskan
              </p>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          title="Lokasi Project"
          description="Sebaran project berdasarkan lokasi."
          icon={<MapPin className="h-5 w-5" />}
        >
          {locationData.length > 0 ? (
            <DonutChart
              data={locationData}
              total={allProjects.length}
              centerLabel="Project"
              size={145}
            />
          ) : (
            <Empty text="Belum ada data lokasi." />
          )}
        </SectionCard>
      </div>

      {/* =================================================
          PRODUKTIVITAS TEKNISI
      ================================================= */}

      <SectionCard
        title="Produktivitas Teknisi"
        description="Jumlah pekerjaan selesai dan project aktif masing-masing teknisi."
        icon={<Activity className="h-5 w-5" />}
      >
        {productivity.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {productivity.map((item) => {
              const percentage =
                item.completed > 0
                  ? Math.max(
                      8,
                      Math.round((item.completed / maxProductivity) * 100),
                    )
                  : 0;

              return (
                <details
                  key={item.id}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:border-rose-200 hover:shadow-[0_10px_28px_rgba(139,0,37,0.06)]"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-xs font-black text-[#8B0025] ring-1 ring-rose-100">
                      {(item.name || "?").slice(0, 1).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11px] font-black text-slate-800">
                          {item.name}
                        </p>

                        <span className="shrink-0 rounded-lg bg-rose-50 px-2 py-1 text-[9px] font-black text-[#8B0025]">
                          {item.completed} pekerjaan
                        </span>
                      </div>

                      <p className="mt-0.5 truncate text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        {item.division}
                      </p>
                    </div>

                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                  </summary>

                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                    {/* PROGRESS */}

                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                          Progress Pekerjaan
                        </span>

                        <span className="text-[10px] font-black text-[#8B0025]">
                          {percentage}%
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white ring-1 ring-slate-200">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#800020] to-[#E11D48] transition-all duration-700"
                          style={{
                            width: `${percentage}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* PROJECT AKTIF */}

                    <div className="mt-4">
                      <div className="mb-2 flex items-center gap-1.5">
                        <FolderKanban className="h-3.5 w-3.5 text-[#8B0025]" />

                        <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                          Project Aktif
                        </span>
                      </div>

                      {item.activeProjects.length > 0 ? (
                        <div className="space-y-1.5">
                          {item.activeProjects.map((projectName) => (
                            <div
                              key={projectName}
                              className="flex items-center gap-2 rounded-xl border border-rose-100 bg-white px-3 py-2"
                            >
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />

                              <span className="truncate text-[10px] font-bold text-slate-700">
                                {projectName}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-[10px] font-semibold text-slate-400">
                          Tidak sedang bertugas di project aktif.
                        </div>
                      )}
                    </div>
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <Empty text="Belum ada data produktivitas teknisi." />
        )}
      </SectionCard>

      {/* =================================================
          PROJECT + KENDALA + BARANG
      ================================================= */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* PROJECT */}

        <SectionCard
          title="Project Aktif & Terjadwal"
          description="Ringkasan project yang sedang berjalan dan akan dimulai."
          icon={<CalendarDays className="h-5 w-5" />}
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />

                <span className="text-[9px] font-black text-emerald-700">
                  AKTIF
                </span>
              </div>

              <p className="mt-3 text-2xl font-black">{totalProjectAktif}</p>

              <p className="text-[10px] font-semibold text-slate-500">
                Project berjalan
              </p>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4">
              <div className="flex items-center justify-between">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />

                <span className="text-[9px] font-black text-blue-700">
                  TERJADWAL
                </span>
              </div>

              <p className="mt-3 text-2xl font-black">
                {totalProjectTerjadwal}
              </p>

              <p className="text-[10px] font-semibold text-slate-500">
                Belum dimulai
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {[...projectsAktif, ...projectsTerjadwal]
              .slice(0, 5)
              .map((project: any) => (
                <Link
                  href={`/admin/project/${project.id}`}
                  key={project.id}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-3 transition hover:border-rose-100 hover:bg-rose-50/30"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-black text-slate-800 group-hover:text-[#8B0025]">
                      {project.nama}
                    </p>

                    <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-500">
                      <MapPin className="h-3 w-3" />

                      {project.lokasi || "-"}
                    </p>
                  </div>

                  <span
                    className={`shrink-0 rounded-lg px-2 py-1 text-[9px] font-black ${
                      normalize(project.status) === "aktif"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {project.status}
                  </span>
                </Link>
              ))}
          </div>
        </SectionCard>

        {/* KENDALA */}

        <SectionCard
          title="Kendala Terbanyak"
          description="Kendala yang paling sering dilaporkan teknisi."
          icon={<AlertTriangle className="h-5 w-5" />}
        >
          {topIssues.length > 0 ? (
            <div className="space-y-4">
              {topIssues.map(([label, value]) => (
                <div key={label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="line-clamp-1 text-[11px] font-bold text-slate-700">
                      {label}
                    </span>

                    <span className="text-[10px] font-black text-[#8B0025]">
                      {value}x
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-rose-50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#800020] to-[#E11D48]"
                      style={{
                        width: `${(value / maxIssue) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada data kendala." />
          )}
        </SectionCard>

        {/* BARANG */}

        <SectionCard
          title="Barang Kurang"
          description="Material dengan jumlah kekurangan tertinggi."
          icon={<Boxes className="h-5 w-5" />}
        >
          {topMaterials.length > 0 ? (
            <div className="space-y-4">
              {topMaterials.map(([label, value]) => (
                <div key={label}>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <span className="line-clamp-1 text-[11px] font-bold text-slate-700">
                      {label}
                    </span>

                    <span className="text-[10px] font-black text-blue-600">
                      {value} pcs
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-blue-50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-sky-400"
                      style={{
                        width: `${(value / maxMaterial) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty text="Belum ada data barang kurang." />
          )}
        </SectionCard>
      </div>

      {/* =================================================
          FOOTER
      ================================================= */}

      <div className="flex flex-col gap-3 rounded-[24px] border border-rose-100 bg-gradient-to-r from-rose-50/80 via-white to-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#8B0025] shadow-sm ring-1 ring-rose-100">
            <CheckCircle2 className="h-5 w-5" />
          </div>

          <div>
            <p className="text-xs font-black text-slate-800">
              ANSELLAPOR Administrator
            </p>

            <p className="mt-0.5 text-[10px] leading-5 text-slate-500">
              Sistem monitoring project dan pelaporan teknisi terintegrasi.
            </p>
          </div>
        </div>

        <span className="text-[10px] font-bold text-slate-400">
          Update: {formatDateTime(new Date())}
        </span>
      </div>
    </div>
  );
}
