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
  MapPin,
  TrendingUp,
  UserCheck,
  Users,
  ChevronDown,
  BriefcaseBusiness,
  ClipboardList,
  Wrench,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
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

/* Warna project (keluarga maroon) dipakai konsisten di donut kendala & bar barang kurang */
const PROJECT_SHADES = ["#8B0025", "#E07A8F", "#5C0019", "#D1456B", "#F2AEBB"];

const OTHER_COLOR = "#CBD5E1";

const PROJECT_PAGE_SIZE = 8;

const TECHNICIAN_PAGE_SIZE = 5;

const DIVISION_KEYS: string[] = ["ELECTRICAL", "CAGES", "VENTILASI"];

const TECHNICIAN_FILTERS = ["all", "aktif", "standby"] as const;

type TechnicianFilter = (typeof TECHNICIAN_FILTERS)[number];

const TECHNICIAN_SECTIONS = [
  { key: "ELECTRICAL", label: "Electrical", param: "pe" },
  { key: "CAGES", label: "Cages", param: "pc" },
  { key: "VENTILASI", label: "Ventilasi", param: "pv" },
  { key: "LAINNYA", label: "Tanpa divisi", param: "po" },
] as const;

const PROJECT_STATUS_FILTERS = ["all", "berjalan", "selesai", "belum"] as const;

type StatusFilter = (typeof PROJECT_STATUS_FILTERS)[number];

type ProjectState = "berjalan" | "selesai" | "belum";

type ProjectRow = {
  id: string;
  nama: string;
  progress: number;
  state: ProjectState;
};

type TechnicianProductivity = {
  id: string;
  name: string;
  division: string;
  divisionKey: string;
  completed: number;
  total: number;
  percentage: number;
  activeProjects: string[];
  isActive: boolean;
};

const PROJECT_STATE_META: Record<
  ProjectState,
  { label: string; color: string; badge: string }
> = {
  berjalan: {
    label: "Berjalan",
    color: "#8B0025",
    badge: "bg-rose-50 text-[#8B0025]",
  },
  selesai: {
    label: "Selesai",
    color: "#10B981",
    badge: "bg-emerald-50 text-emerald-700",
  },
  belum: {
    label: "Belum mulai",
    color: "#CBD5E1",
    badge: "bg-slate-100 text-slate-500",
  },
};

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

            /* Satu segmen penuh (360°) tidak bisa digambar dengan arc path */
            if (sweep >= 359.99) {
              return (
                <circle
                  key={`${item.label}-${index}`}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={item.color ?? COLORS[index % COLORS.length]}
                  strokeWidth="18"
                />
              );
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
  id,
}: {
  id?: string;
  title: string;
  description?: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-6 overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.045)] ${className}`}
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
   PROGRESS PROJECT ROW (LOLLIPOP)
========================================================= */

function ProjectProgressRow({
  row,
  selectHref,
  detailHref,
  selected,
}: {
  row: ProjectRow;
  selectHref: string;
  detailHref: string;
  selected: boolean;
}) {
  const meta = PROJECT_STATE_META[row.state];

  return (
    <div
      className={`grid grid-cols-[minmax(0,6.5rem)_1fr_2.75rem] items-center gap-3 rounded-xl px-2 py-2.5 transition sm:grid-cols-[minmax(0,10rem)_1fr_2.75rem_5.5rem_1rem] ${
        selected ? "bg-rose-50/60 ring-1 ring-rose-100" : "hover:bg-slate-50"
      }`}
    >
      <Link
        href={selectHref}
        title={row.nama}
        className={`truncate text-[11px] font-black transition hover:text-[#8B0025] ${
          selected ? "text-[#8B0025]" : "text-slate-800"
        }`}
      >
        {row.nama}
      </Link>

      <div className="relative mx-2 h-5">
        {[0, 50, 100].map((grid) => (
          <span
            key={grid}
            className="absolute inset-y-0 w-px border-l border-dashed border-slate-200"
            style={{ left: `${grid}%` }}
          />
        ))}

        <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-slate-100" />

        {row.progress > 0 && (
          <span
            className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full"
            style={{
              width: `${row.progress}%`,
              backgroundColor: meta.color,
            }}
          />
        )}

        {row.state === "selesai" ? (
          <span
            className="absolute top-1/2 flex h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-emerald-500 text-white"
            style={{ left: `${row.progress}%` }}
          >
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        ) : (
          <span
            className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#8B0025] ${
              row.state === "berjalan" ? "bg-[#8B0025]" : "bg-white"
            }`}
            style={{ left: `${row.progress}%` }}
          />
        )}
      </div>

      <span className="text-right text-[11px] font-black text-slate-900">
        {row.progress}%
      </span>

      <span
        className={`hidden justify-center rounded-full px-2.5 py-1 text-[9px] font-black sm:inline-flex ${meta.badge}`}
      >
        {meta.label}
      </span>

      <Link
        href={detailHref}
        aria-label={`Buka detail ${row.nama}`}
        className="hidden text-slate-300 transition hover:text-[#8B0025] sm:block"
      >
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

/* =========================================================
   PRODUKTIVITAS TEKNISI ROW
========================================================= */

function TechnicianRow({ item }: { item: TechnicianProductivity }) {
  const firstProject = item.activeProjects[0] ?? "";

  const extraProject =
    item.activeProjects.length > 1 ? ` +${item.activeProjects.length - 1}` : "";

  return (
    <div
      title={
        item.isActive
          ? `${item.name}: ${item.completed} dari ${item.total} pekerjaan selesai (${item.percentage}%)`
          : `${item.name}: standby, belum ditugaskan di project aktif`
      }
      className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2.5 rounded-xl px-3 py-3 transition-colors hover:bg-rose-50/60 sm:grid-cols-[2.25rem_minmax(0,1fr)_minmax(5rem,1.1fr)_auto]"
    >
      <div
        className={`col-start-1 row-start-1 flex h-9 w-9 items-center justify-center rounded-full text-xs font-black ring-1 ${
          item.isActive
            ? "bg-rose-50 text-[#8B0025] ring-rose-100"
            : "bg-slate-100 text-slate-500 ring-slate-200"
        }`}
      >
        {(item.name || "?").slice(0, 1).toUpperCase()}
      </div>

      <div className="col-start-2 row-start-1 min-w-0">
        <p className="truncate text-[12px] font-black text-slate-800">
          {item.name}
        </p>

        <p
          className="truncate text-[10px] font-semibold text-slate-400"
          title={item.activeProjects.join(", ")}
        >
          {item.isActive
            ? `${firstProject}${extraProject}`
            : "Belum ditugaskan"}
        </p>
      </div>

      <div className="col-span-2 col-start-2 row-start-2 flex min-w-0 items-center gap-2.5 sm:col-span-1 sm:col-start-3 sm:row-start-1">
        <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-rose-100">
          <div
            className="h-full rounded-full bg-[#8B0025] transition-all duration-700"
            style={{ width: `${item.percentage}%` }}
          />
        </div>

        <span
          className={`w-9 shrink-0 text-right text-[10px] font-black ${
            item.isActive ? "text-[#8B0025]" : "text-slate-300"
          }`}
        >
          {item.isActive ? `${item.percentage}%` : "—"}
        </span>
      </div>

      <div className="col-start-3 row-start-1 flex justify-end whitespace-nowrap text-right sm:col-start-4">
        {item.isActive ? (
          <span className="text-xs font-black text-slate-900">
            {item.completed}
            <span className="font-semibold text-slate-400">
              {" "}
              / {item.total}
            </span>
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[9px] font-black text-slate-500">
            Standby
          </span>
        )}
      </div>
    </div>
  );
}

/* =========================================================
   PAGER PER SECTION
========================================================= */

function SectionPager({
  page,
  totalPages,
  start,
  count,
  total,
  prevHref,
  nextHref,
}: {
  page: number;
  totalPages: number;
  start: number;
  count: number;
  total: number;
  prevHref: string;
  nextHref: string;
}) {
  const buttonClass =
    "flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200 transition hover:text-[#8B0025]";

  const disabledClass =
    "flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-300 ring-1 ring-slate-100";

  return (
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] font-semibold text-slate-500">
      <span>
        {start + 1}–{start + count} dari {total}
      </span>

      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          <Link
            href={prevHref}
            aria-label="Halaman sebelumnya"
            className={buttonClass}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span className={disabledClass}>
            <ChevronLeft className="h-3.5 w-3.5" />
          </span>
        )}

        <span className="min-w-[2.5rem] text-center font-black text-[#8B0025]">
          {page} / {totalPages}
        </span>

        {page < totalPages ? (
          <Link
            href={nextHref}
            aria-label="Halaman berikutnya"
            className={buttonClass}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span className={disabledClass}>
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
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
    status?: string;
    q?: string;
    page?: string;
    project?: string;
    pe?: string;
    pc?: string;
    pv?: string;
    po?: string;
    tf?: string;
  }>;
}) {
  const params = (await searchParams) ?? {};

  const range = ["7", "30", "90", "180"].includes(params.range ?? "")
    ? Number(params.range)
    : 30;

  const statusFilter: StatusFilter = (
    PROJECT_STATUS_FILTERS as readonly string[]
  ).includes(params.status ?? "")
    ? (params.status as StatusFilter)
    : "all";

  const searchQuery = (params.q ?? "").trim();

  const requestedPage = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const selectedProjectId = params.project ?? "";

  const parsePage = (value?: string) =>
    Math.max(1, parseInt(value ?? "1", 10) || 1);

  /* Halaman produktivitas teknisi per section divisi */
  const requestedTechnicianPages: Record<"pe" | "pc" | "pv" | "po", number> = {
    pe: parsePage(params.pe),
    pc: parsePage(params.pc),
    pv: parsePage(params.pv),
    po: parsePage(params.po),
  };

  const technicianFilter: TechnicianFilter = (
    TECHNICIAN_FILTERS as readonly string[]
  ).includes(params.tf ?? "")
    ? (params.tf as TechnicianFilter)
    : "all";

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
     PROGRESS PROJECT (LIST + FILTER + PAGINATION)
  ===================================================== */

  const projectRows: ProjectRow[] = allProjects.map((project: any) => {
    const computed = progressOfProject(project);

    /* Status "Selesai" di database dianggap final oleh admin */
    const isDone = normalize(project.status) === "selesai" || computed >= 100;

    const state: ProjectState = isDone
      ? "selesai"
      : computed <= 0
        ? "belum"
        : "berjalan";

    return {
      id: project.id,
      nama: project.nama || "Project",
      progress: isDone ? 100 : computed,
      state,
    };
  });

  const projectStateCount: Record<ProjectState, number> = {
    berjalan: projectRows.filter((row) => row.state === "berjalan").length,
    selesai: projectRows.filter((row) => row.state === "selesai").length,
    belum: projectRows.filter((row) => row.state === "belum").length,
  };

  const projectStatusData = (
    ["berjalan", "selesai", "belum"] as ProjectState[]
  ).map((key) => ({
    label: PROJECT_STATE_META[key].label,
    value: projectStateCount[key],
    color: PROJECT_STATE_META[key].color,
  }));

  /* Berjalan tampil lebih dulu, project selesai di urutan terakhir */
  const stateRank: Record<ProjectState, number> = {
    berjalan: 0,
    belum: 1,
    selesai: 2,
  };

  const filteredProjectRows = projectRows
    .filter(
      (row) =>
        (statusFilter === "all" || row.state === statusFilter) &&
        (!searchQuery || normalize(row.nama).includes(normalize(searchQuery))),
    )
    .sort(
      (a, b) =>
        stateRank[a.state] - stateRank[b.state] ||
        b.progress - a.progress ||
        a.nama.localeCompare(b.nama),
    );

  const projectTotalPages = Math.max(
    1,
    Math.ceil(filteredProjectRows.length / PROJECT_PAGE_SIZE),
  );

  const projectPage = Math.min(requestedPage, projectTotalPages);

  const projectPageStart = (projectPage - 1) * PROJECT_PAGE_SIZE;

  const pagedProjectRows = filteredProjectRows.slice(
    projectPageStart,
    projectPageStart + PROJECT_PAGE_SIZE,
  );

  const statusChips: { value: StatusFilter; label: string; count: number }[] = [
    { value: "all", label: "Semua", count: projectRows.length },
    {
      value: "berjalan",
      label: "Berjalan",
      count: projectStateCount.berjalan,
    },
    { value: "selesai", label: "Selesai", count: projectStateCount.selesai },
    { value: "belum", label: "Belum mulai", count: projectStateCount.belum },
  ];

  /* Link yang mempertahankan filter, pencarian, halaman, project & periode */
  const buildHref = (
    overrides: Partial<
      Record<
        | "range"
        | "status"
        | "q"
        | "page"
        | "project"
        | "pe"
        | "pc"
        | "pv"
        | "po"
        | "tf",
        string
      >
    > = {},
    hash: string = "progress-project",
  ) => {
    const merged = {
      range: String(range),
      status: statusFilter,
      q: searchQuery,
      page: String(projectPage),
      project: selectedProjectId,
      pe: String(requestedTechnicianPages.pe),
      pc: String(requestedTechnicianPages.pc),
      pv: String(requestedTechnicianPages.pv),
      po: String(requestedTechnicianPages.po),
      tf: technicianFilter,
      ...overrides,
    };

    const search = new URLSearchParams();

    if (merged.range && merged.range !== "30")
      search.set("range", merged.range);

    if (merged.status && merged.status !== "all")
      search.set("status", merged.status);

    if (merged.q) search.set("q", merged.q);

    if (merged.page && merged.page !== "1") search.set("page", merged.page);

    if (merged.project) search.set("project", merged.project);

    if (merged.pe && merged.pe !== "1") search.set("pe", merged.pe);

    if (merged.pc && merged.pc !== "1") search.set("pc", merged.pc);

    if (merged.pv && merged.pv !== "1") search.set("pv", merged.pv);

    if (merged.po && merged.po !== "1") search.set("po", merged.po);

    if (merged.tf && merged.tf !== "all") search.set("tf", merged.tf);

    const qs = search.toString();

    return `?${qs}#${hash}`;
  };

  /* Tren harian hanya dihitung untuk project yang dipilih */
  const selectedProject: any =
    allProjects.find((project: any) => project.id === selectedProjectId) ??
    null;

  const trend = selectedProject
    ? buildProgressTrend([selectedProject], range)
    : [];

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
     WARNA PROJECT (KONSISTEN DI KENDALA & BARANG)
  ===================================================== */

  const projectNameById = new Map<string, string>();

  allProjects.forEach((project: any) => {
    projectNameById.set(project.id, project.nama || "Project");
  });

  const projectReportCount = new Map<string, number>();

  [...allLaporanKendala, ...allLaporanBarang].forEach((item: any) => {
    if (!item.projectId) return;

    projectReportCount.set(
      item.projectId,
      (projectReportCount.get(item.projectId) ?? 0) + 1,
    );
  });

  const projectColorMap = new Map<string, string>(
    [...projectReportCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, PROJECT_SHADES.length)
      .map(([id], index) => [id, PROJECT_SHADES[index]] as [string, string]),
  );

  const colorOfProject = (projectId: string) =>
    projectColorMap.get(projectId) ?? OTHER_COLOR;

  /* =====================================================
     PRODUKTIVITAS TEKNISI
     Total  = pekerjaan (MasterPekerjaanProject) pada project aktif
              yang kategorinya sama dengan divisi penugasan teknisi
     Selesai = pekerjaan unik di total tersebut yang dicentang
              (isCompleted) pada laporan harian teknisi itu
  ===================================================== */

  const masterTaskInfo = new Map<
    string,
    { projectId: string; kategori: string }
  >();

  const taskTotalByPool = new Map<string, number>();

  allProjects.forEach((project: any) => {
    (project.masterPekerjaan ?? []).forEach((task: any) => {
      const kategori = String(task.kategori ?? "").toUpperCase();

      masterTaskInfo.set(String(task.id), {
        projectId: project.id,
        kategori,
      });

      const poolKey = `${project.id}|${kategori}`;

      taskTotalByPool.set(poolKey, (taskTotalByPool.get(poolKey) ?? 0) + 1);
    });
  });

  /* =====================================================
     PROJECT AKTIF TEKNISI
  ===================================================== */

  const activeProjectsByTechnician = new Map<string, string[]>();

  const activePoolsByTechnician = new Map<string, Set<string>>();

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

    if (!activePoolsByTechnician.has(assignment.teknisiId)) {
      activePoolsByTechnician.set(assignment.teknisiId, new Set<string>());
    }

    activePoolsByTechnician
      .get(assignment.teknisiId)!
      .add(
        `${assignment.projectId}|${String(assignment.divisi ?? "").toUpperCase()}`,
      );
  });

  const completedTasksByTechnician = new Map<string, Set<string>>();

  allProjects.forEach((project: any) => {
    (project.laporanHarian ?? []).forEach((laporan: any) => {
      if (!laporan.teknisiId) {
        return;
      }

      const pools = activePoolsByTechnician.get(laporan.teknisiId);

      if (!pools) {
        return;
      }

      (laporan.detailPekerjaan ?? []).forEach((detail: any) => {
        if (!detail.isCompleted) {
          return;
        }

        const info = masterTaskInfo.get(String(detail.masterPekerjaanId));

        if (!info || !pools.has(`${info.projectId}|${info.kategori}`)) {
          return;
        }

        if (!completedTasksByTechnician.has(laporan.teknisiId)) {
          completedTasksByTechnician.set(laporan.teknisiId, new Set<string>());
        }

        completedTasksByTechnician
          .get(laporan.teknisiId)!
          .add(String(detail.masterPekerjaanId));
      });
    });
  });

  /* Semua teknisi (role TEKNISI) ikut tampil, dikelompokkan per divisi.
     Teknisi tanpa penugasan di project aktif ditandai standby. */
  const productivityAll: TechnicianProductivity[] = allTeknisi
    .map((teknisi: any) => {
      const pools = activePoolsByTechnician.get(teknisi.id);

      const total = pools
        ? [...pools].reduce(
            (sum, poolKey) => sum + (taskTotalByPool.get(poolKey) ?? 0),
            0,
          )
        : 0;

      const completed = completedTasksByTechnician.get(teknisi.id)?.size ?? 0;

      const divisionKey = String(teknisi.divisi ?? "").toUpperCase();

      return {
        id: teknisi.id,

        name: teknisi.nama || "Tanpa Nama",

        division: divisionLabels[divisionKey] ?? (teknisi.divisi || "-"),

        divisionKey,

        completed,

        total,

        percentage:
          total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0,

        activeProjects: activeProjectsByTechnician.get(teknisi.id) ?? [],

        isActive: Boolean(pools),
      };
    })
    .sort(
      (a, b) =>
        Number(b.isActive) - Number(a.isActive) ||
        b.completed - a.completed ||
        b.total - a.total ||
        a.name.localeCompare(b.name),
    );

  const technicianCount = {
    all: productivityAll.length,
    aktif: productivityAll.filter((item) => item.isActive).length,
    standby: productivityAll.filter((item) => !item.isActive).length,
  };

  const productivityFiltered = productivityAll.filter(
    (item) =>
      technicianFilter === "all" ||
      (technicianFilter === "aktif" ? item.isActive : !item.isActive),
  );

  /* Tiga section divisi, masing-masing 5 baris per halaman */
  const productivitySections = TECHNICIAN_SECTIONS.map((section) => {
    const belongs = (item: TechnicianProductivity) =>
      section.key === "LAINNYA"
        ? !DIVISION_KEYS.includes(item.divisionKey)
        : item.divisionKey === section.key;

    const overall = productivityAll.filter(belongs);

    const list = productivityFiltered.filter(belongs);

    const totalPages = Math.max(
      1,
      Math.ceil(list.length / TECHNICIAN_PAGE_SIZE),
    );

    const page = Math.min(requestedTechnicianPages[section.param], totalPages);

    const start = (page - 1) * TECHNICIAN_PAGE_SIZE;

    return {
      ...section,
      overall: overall.length,
      overallActive: overall.filter((item) => item.isActive).length,
      total: list.length,
      page,
      totalPages,
      start,
      rows: list.slice(start, start + TECHNICIAN_PAGE_SIZE),
    };
  }).filter((section) => section.key !== "LAINNYA" || section.overall > 0);

  /* =====================================================
     KENDALA
  ===================================================== */

  const issueGroups = new Map<
    string,
    {
      label: string;
      count: number;
      projects: Map<string, number>;
    }
  >();

  allLaporanKendala.forEach((item: any) => {
    const label = item.catatanKendala?.trim() || "Kendala umum";

    const key = normalize(label);

    if (!issueGroups.has(key)) {
      issueGroups.set(key, { label, count: 0, projects: new Map() });
    }

    const group = issueGroups.get(key)!;

    group.count += 1;

    group.projects.set(
      item.projectId,
      (group.projects.get(item.projectId) ?? 0) + 1,
    );
  });

  const topIssues = [...issueGroups.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((issue) => ({
      label: issue.label,
      count: issue.count,
      projects: [...issue.projects.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([projectId]) => ({
          id: projectId,
          name: projectNameById.get(projectId) ?? "Project",
        })),
    }));

  /* Sebaran kendala per project (donut) */

  const kendalaByProject = new Map<string, number>();

  allLaporanKendala.forEach((item: any) => {
    kendalaByProject.set(
      item.projectId,
      (kendalaByProject.get(item.projectId) ?? 0) + 1,
    );
  });

  const kendalaDonutData = (() => {
    const entries = [...kendalaByProject.entries()];

    const colored = entries
      .filter(([projectId]) => projectColorMap.has(projectId))
      .sort((a, b) => b[1] - a[1])
      .map(([projectId, value]) => ({
        label: projectNameById.get(projectId) ?? "Project",
        value,
        color: colorOfProject(projectId),
      }));

    const other = entries
      .filter(([projectId]) => !projectColorMap.has(projectId))
      .reduce((sum, [, value]) => sum + value, 0);

    return other > 0
      ? [...colored, { label: "Lainnya", value: other, color: OTHER_COLOR }]
      : colored;
  })();

  /* =====================================================
     BARANG
  ===================================================== */

  const materialGroups = new Map<
    string,
    {
      label: string;
      unit: string;
      total: number;
      byProject: Map<string, number>;
    }
  >();

  allLaporanBarang.forEach((item: any) => {
    const label = item.namaBarang?.trim() || "Material";

    const key = normalize(label);

    const quantity = Number(item.jumlah || 0);

    if (!materialGroups.has(key)) {
      materialGroups.set(key, {
        label,
        unit: item.satuan?.trim() || "pcs",
        total: 0,
        byProject: new Map(),
      });
    }

    const group = materialGroups.get(key)!;

    group.total += quantity;

    group.byProject.set(
      item.projectId,
      (group.byProject.get(item.projectId) ?? 0) + quantity,
    );
  });

  const topMaterials = [...materialGroups.values()]
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const maxMaterial = Math.max(...topMaterials.map((item) => item.total), 1);

  /* Segmen warna per project untuk satu bar material */
  const getMaterialSegments = (material: (typeof topMaterials)[number]) => {
    const segments = [...projectColorMap.keys()]
      .filter((projectId) => (material.byProject.get(projectId) ?? 0) > 0)
      .map((projectId) => ({
        id: projectId,
        label: projectNameById.get(projectId) ?? "Project",
        quantity: material.byProject.get(projectId) ?? 0,
        color: colorOfProject(projectId),
      }));

    const otherQuantity = [...material.byProject.entries()]
      .filter(([projectId]) => !projectColorMap.has(projectId))
      .reduce((sum, [, value]) => sum + value, 0);

    if (otherQuantity > 0) {
      segments.push({
        id: "__other",
        label: "Lainnya",
        quantity: otherQuantity,
        color: OTHER_COLOR,
      });
    }

    return segments;
  };

  const materialLegend = (() => {
    const usedProjectIds = new Set<string>();

    const flags = { hasOther: false };

    topMaterials.forEach((material) => {
      material.byProject.forEach((quantity, projectId) => {
        if (quantity <= 0) return;

        if (projectColorMap.has(projectId)) {
          usedProjectIds.add(projectId);
        } else {
          flags.hasOther = true;
        }
      });
    });

    const items = [...projectColorMap.keys()]
      .filter((projectId) => usedProjectIds.has(projectId))
      .map((projectId) => ({
        label: projectNameById.get(projectId) ?? "Project",
        color: colorOfProject(projectId),
      }));

    if (flags.hasOther) {
      items.push({ label: "Lainnya", color: OTHER_COLOR });
    }

    return items;
  })();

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
          id="progress-project"
          title="Progress Project"
          description="Status dan progress akumulasi tiap project. Klik nama project untuk melihat tren harian."
          icon={<TrendingUp className="h-5 w-5" />}
        >
          {allProjects.length > 0 ? (
            <div className="space-y-5">
              {/* RINGKASAN STATUS + FILTER */}

              <div className="flex flex-wrap items-center justify-between gap-5">
                <div className="w-[290px] max-w-full">
                  <DonutChart
                    data={projectStatusData}
                    total={allProjects.length}
                    centerLabel="Project"
                    size={120}
                  />
                </div>

                <div className="flex min-w-[250px] flex-1 flex-col gap-3 sm:items-end">
                  <div className="flex flex-wrap gap-1.5">
                    {statusChips.map((chip) => (
                      <Link
                        key={chip.value}
                        href={buildHref({ status: chip.value, page: "1" })}
                        className={`rounded-full px-3 py-1.5 text-[10px] font-black transition ${
                          statusFilter === chip.value
                            ? "bg-[#800020] text-white shadow-sm"
                            : "bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-[#8B0025]"
                        }`}
                      >
                        {chip.label} {chip.count}
                      </Link>
                    ))}
                  </div>

                  <form
                    action="#progress-project"
                    method="get"
                    className="relative w-full sm:w-64"
                  >
                    {range !== 30 && (
                      <input type="hidden" name="range" value={range} />
                    )}

                    {statusFilter !== "all" && (
                      <input type="hidden" name="status" value={statusFilter} />
                    )}

                    {selectedProjectId && (
                      <input
                        type="hidden"
                        name="project"
                        value={selectedProjectId}
                      />
                    )}

                    <input
                      type="text"
                      name="q"
                      defaultValue={searchQuery}
                      placeholder="Cari project..."
                      className="w-full rounded-full border border-slate-200 bg-white py-2 pl-4 pr-10 text-[11px] font-medium text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-rose-300 focus:ring-2 focus:ring-rose-100"
                    />

                    <button
                      type="submit"
                      aria-label="Cari project"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-[#8B0025]"
                    >
                      <Search className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </div>

              {/* LIST PROGRESS (LOLLIPOP) */}

              {pagedProjectRows.length > 0 ? (
                <div>
                  <div className="grid grid-cols-[minmax(0,6.5rem)_1fr_2.75rem] gap-3 px-2 pb-1 sm:grid-cols-[minmax(0,10rem)_1fr_2.75rem_5.5rem_1rem]">
                    <div />

                    <div className="relative mx-2 h-3 text-[9px] font-semibold text-slate-400">
                      <span className="absolute left-0 -translate-x-1/2">
                        0
                      </span>

                      <span className="absolute left-1/2 -translate-x-1/2">
                        50
                      </span>

                      <span className="absolute right-0 translate-x-1/2">
                        100%
                      </span>
                    </div>

                    <div />

                    <div className="hidden sm:block" />

                    <div className="hidden sm:block" />
                  </div>

                  <div className="divide-y divide-slate-100 border-t border-slate-100">
                    {pagedProjectRows.map((row) => (
                      <ProjectProgressRow
                        key={row.id}
                        row={row}
                        selected={row.id === selectedProjectId}
                        selectHref={buildHref({ project: row.id })}
                        detailHref={`/admin/project/${row.id}`}
                      />
                    ))}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-[10px] font-semibold text-slate-500">
                    <span>
                      Menampilkan {projectPageStart + 1}–
                      {projectPageStart + pagedProjectRows.length} dari{" "}
                      {filteredProjectRows.length} project
                    </span>

                    <div className="flex items-center gap-2">
                      {projectPage > 1 ? (
                        <Link
                          href={buildHref({ page: String(projectPage - 1) })}
                          aria-label="Halaman sebelumnya"
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition hover:bg-rose-50 hover:text-[#8B0025]"
                        >
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-300">
                          <ChevronLeft className="h-3.5 w-3.5" />
                        </span>
                      )}

                      <span className="font-black text-[#8B0025]">
                        Halaman {projectPage} / {projectTotalPages}
                      </span>

                      {projectPage < projectTotalPages ? (
                        <Link
                          href={buildHref({ page: String(projectPage + 1) })}
                          aria-label="Halaman berikutnya"
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 transition hover:bg-rose-50 hover:text-[#8B0025]"
                        >
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50 text-slate-300">
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <Empty text="Tidak ada project yang cocok dengan filter atau pencarian." />
              )}

              {/* TREN HARIAN PROJECT TERPILIH */}

              {selectedProject ? (
                <div className="rounded-2xl border border-rose-100 bg-rose-50/30 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-slate-800">
                        Tren {selectedProject.nama}
                      </p>

                      <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                        <Clock3 className="h-3 w-3" />
                        Periode{" "}
                        {
                          RANGE_OPTIONS.find(
                            (item) => item.value === String(range),
                          )?.label
                        }{" "}
                        • Progress akumulasi per hari
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex rounded-xl bg-slate-100 p-1">
                        {RANGE_OPTIONS.map((option) => (
                          <Link
                            key={option.value}
                            href={buildHref({ range: option.value })}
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

                      <Link
                        href={buildHref({ project: "" })}
                        aria-label="Tutup tren project"
                        className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-400 ring-1 ring-slate-200 transition hover:text-[#8B0025]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {(selectedProject.laporanHarian ?? []).length > 0 ? (
                    <TrendChart trend={trend} projects={[selectedProject]} />
                  ) : (
                    <Empty text="Project ini belum memiliki laporan harian untuk dibuat grafik progress." />
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-[11px] font-medium text-slate-400">
                  <Clock3 className="h-3.5 w-3.5 shrink-0" />
                  Pilih salah satu project di atas untuk melihat tren progress
                  hariannya.
                </div>
              )}
            </div>
          ) : (
            <Empty text="Belum ada project untuk ditampilkan." />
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
        id="produktivitas-teknisi"
        title="Produktivitas Teknisi"
        description="Pekerjaan selesai dibanding total pekerjaan teknisi di project aktif, per divisi."
        icon={<Activity className="h-5 w-5" />}
      >
        {productivityAll.length > 0 ? (
          <div className="space-y-6 px-1 pb-1 sm:px-3">
            {/* RINGKASAN + FILTER */}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { value: "all", label: "Semua" },
                    { value: "aktif", label: "Aktif" },
                    { value: "standby", label: "Standby" },
                  ] as { value: TechnicianFilter; label: string }[]
                ).map((chip) => (
                  <Link
                    key={chip.value}
                    href={buildHref(
                      { tf: chip.value, pe: "1", pc: "1", pv: "1", po: "1" },
                      "produktivitas-teknisi",
                    )}
                    className={`rounded-full px-3.5 py-1.5 text-[10px] font-black transition ${
                      technicianFilter === chip.value
                        ? "bg-[#800020] text-white shadow-sm"
                        : "bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-[#8B0025]"
                    }`}
                  >
                    {chip.label} {technicianCount[chip.value]}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[10px] font-bold text-slate-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#8B0025]" />
                  Selesai
                </span>

                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-rose-100" />
                  Belum selesai
                </span>
              </div>
            </div>

            {/* SECTION PER DIVISI */}

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              {productivitySections.map((section) => (
                <div
                  key={section.key}
                  className="flex min-w-0 flex-col rounded-2xl border border-slate-100 bg-slate-50/50 p-4 sm:p-5"
                >
                  <div className="mb-3 flex items-start justify-between gap-3 px-1">
                    <div className="min-w-0">
                      <p className="text-sm font-black text-slate-900">
                        {section.label}
                      </p>

                      <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
                        {section.overallActive} aktif ·{" "}
                        {section.overall - section.overallActive} standby
                      </p>
                    </div>

                    <span className="shrink-0 rounded-lg bg-rose-50 px-2.5 py-1 text-[10px] font-black text-[#8B0025]">
                      {section.overall} teknisi
                    </span>
                  </div>

                  <div className="flex-1 divide-y divide-slate-100/80 xl:min-h-[345px]">
                    {section.rows.length > 0 ? (
                      section.rows.map((item) => (
                        <TechnicianRow key={item.id} item={item} />
                      ))
                    ) : (
                      <Empty
                        text={`Tidak ada teknisi ${section.label} untuk filter ini.`}
                      />
                    )}
                  </div>

                  {section.totalPages > 1 && (
                    <SectionPager
                      page={section.page}
                      totalPages={section.totalPages}
                      start={section.start}
                      count={section.rows.length}
                      total={section.total}
                      prevHref={buildHref(
                        { [section.param]: String(section.page - 1) },
                        "produktivitas-teknisi",
                      )}
                      nextHref={buildHref(
                        { [section.param]: String(section.page + 1) },
                        "produktivitas-teknisi",
                      )}
                    />
                  )}
                </div>
              ))}
            </div>

            <p className="border-t border-slate-100 pt-4 text-[10px] font-semibold text-slate-400">
              Total {technicianCount.all} teknisi · {technicianCount.aktif}{" "}
              bertugas di project aktif · {technicianCount.standby} standby
            </p>
          </div>
        ) : (
          <Empty text="Belum ada data teknisi." />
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
          description="Kendala yang paling sering dilaporkan teknisi, beserta project asalnya."
          icon={<AlertTriangle className="h-5 w-5" />}
        >
          {topIssues.length > 0 ? (
            <div className="space-y-4">
              <DonutChart
                data={kendalaDonutData}
                total={totalKendala}
                centerLabel="Kendala"
                size={125}
              />

              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {topIssues.map((issue) => (
                  <div
                    key={issue.label}
                    className="flex items-start gap-2.5 py-3"
                  >
                    <span
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: issue.projects[0]
                          ? colorOfProject(issue.projects[0].id)
                          : OTHER_COLOR,
                      }}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold leading-snug text-slate-800">
                        {issue.label}
                      </p>

                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {issue.projects.slice(0, 2).map((project) => (
                          <span
                            key={project.id}
                            className="max-w-[150px] truncate rounded-md bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-600"
                          >
                            {project.name}
                          </span>
                        ))}

                        {issue.projects.length > 2 && (
                          <span
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[9px] font-semibold text-slate-500"
                            title={issue.projects
                              .slice(2)
                              .map((project) => project.name)
                              .join(", ")}
                          >
                            +{issue.projects.length - 2}
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="shrink-0 text-[11px] font-black text-[#8B0025]">
                      {issue.count}x
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <Empty text="Belum ada data kendala." />
          )}
        </SectionCard>

        {/* BARANG */}

        <SectionCard
          title="Barang Kurang"
          description="Material dengan jumlah kekurangan tertinggi. Warna menunjukkan project."
          icon={<Boxes className="h-5 w-5" />}
        >
          {topMaterials.length > 0 ? (
            <div className="space-y-4">
              {materialLegend.length > 0 && (
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {materialLegend.map((item) => (
                    <span
                      key={item.label}
                      className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-500"
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: item.color }}
                      />

                      <span className="max-w-[130px] truncate">
                        {item.label}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {topMaterials.map((material) => {
                const segments = getMaterialSegments(material);

                return (
                  <div key={material.label}>
                    <div className="mb-1.5 flex items-start justify-between gap-3">
                      <span className="text-[11px] font-bold leading-snug text-slate-700">
                        {material.label}
                      </span>

                      <span className="shrink-0 text-[10px] font-black text-[#8B0025]">
                        {material.total} {material.unit}
                      </span>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-rose-50">
                      <div
                        className="flex h-full gap-0.5 overflow-hidden rounded-full"
                        style={{
                          width: `${Math.max(
                            (material.total / maxMaterial) * 100,
                            3,
                          )}%`,
                        }}
                      >
                        {segments.map((segment) => (
                          <div
                            key={segment.id}
                            title={`${segment.label}: ${segment.quantity} ${material.unit}`}
                            className="h-full"
                            style={{
                              flexGrow: segment.quantity,
                              flexBasis: 0,
                              minWidth: 4,
                              backgroundColor: segment.color,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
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
