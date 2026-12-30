import { db } from "@/lib/db";

export interface ProjectModuleOption {
  key: string; // misal: "CAGES", "ELECTRICAL", "VENTILASI:KIPAS", "CUSTOM:PENDAMPINGAN"
  label: string;
  subtitle: string;
  kategoriEnum: "ELECTRICAL" | "CAGES" | "VENTILASI";
  subKategori: string | null;
  isCustom: boolean;
  taskNames: string[];
}

export function encodeCustomCategorySub(
  categoryName: string,
  subName?: string,
): string {
  const cat = normalizeToken(categoryName);
  const sub = normalizeToken(subName);
  if (!cat) return sub || "";
  return sub ? `CAT:${cat}:${sub}` : `CAT:${cat}`;
}

export function decodeSubKategori(raw: string | null | undefined): {
  isCustomCategory: boolean;
  customCategory: string | null;
  subLabel: string | null;
} {
  const clean = normalizeToken(raw);
  if (!clean) {
    return { isCustomCategory: false, customCategory: null, subLabel: null };
  }
  if (clean.startsWith("CAT:")) {
    const parts = clean.split(":").filter(Boolean); // ["CAT", "PENDAMPINGAN", "OPSIONAL"]
    return {
      isCustomCategory: true,
      customCategory: parts[1] || null,
      subLabel: parts[2] || null,
    };
  }
  return { isCustomCategory: false, customCategory: null, subLabel: clean };
}

export function normalizeToken(value: string | null | undefined): string {
  return String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_")
    .replace(/[^A-Z0-9_:]/g, "");
}

export async function getProjectModuleOptions(): Promise<
  ProjectModuleOption[]
> {
  const globals = await db.masterPekerjaanGlobal.findMany({
    orderBy: { createdAt: "asc" },
  });

  const baseModules: ProjectModuleOption[] = [
    {
      key: "CAGES",
      label: "Cages (Kandang)",
      subtitle: "Pemasangan kandang",
      kategoriEnum: "CAGES",
      subKategori: null,
      isCustom: false,
      taskNames: [],
    },
    {
      key: "ELECTRICAL",
      label: "Electrical",
      subtitle: "Instalasi listrik & panel",
      kategoriEnum: "ELECTRICAL",
      subKategori: null,
      isCustom: false,
      taskNames: [],
    },
    {
      key: "VENTILASI:KIPAS",
      label: "Ventilasi: Kipas",
      subtitle: "Pemasangan kipas",
      kategoriEnum: "VENTILASI",
      subKategori: "KIPAS",
      isCustom: false,
      taskNames: [],
    },
    {
      key: "VENTILASI:COOLINGPAD",
      label: "Ventilasi: Cooling Pad",
      subtitle: "Instalasi cooling pad",
      kategoriEnum: "VENTILASI",
      subKategori: "COOLINGPAD",
      isCustom: false,
      taskNames: [],
    },
    {
      key: "VENTILASI:CURTAIN",
      label: "Ventilasi: Curtain",
      subtitle: "Pemasangan curtain",
      kategoriEnum: "VENTILASI",
      subKategori: "CURTAIN",
      isCustom: false,
      taskNames: [],
    },
    {
      key: "VENTILASI:DEFLECTOR",
      label: "Ventilasi: Deflector",
      subtitle: "Pemasangan deflector",
      kategoriEnum: "VENTILASI",
      subKategori: "DEFLECTOR",
      isCustom: false,
      taskNames: [],
    },
  ];

  const byKey = new Map<string, ProjectModuleOption>(
    baseModules.map((m) => [m.key, { ...m }]),
  );

  for (const row of globals) {
    const katEnum =
      row.kategori === "CAGES" || row.kategori === "VENTILASI"
        ? row.kategori
        : "ELECTRICAL";
    const decoded = decodeSubKategori(row.subKategori);

    let key = katEnum;
    if (decoded.isCustomCategory && decoded.customCategory) {
      key = `CUSTOM:${decoded.customCategory}`;
      if (!byKey.has(key)) {
        const pretty = decoded.customCategory.replace(/_/g, " ");
        byKey.set(key, {
          key,
          label: pretty,
          subtitle: `Kategori custom (DB: ${katEnum})`,
          kategoriEnum: katEnum,
          subKategori: `CAT:${decoded.customCategory}`,
          isCustom: true,
          taskNames: [],
        });
      }
    } else if (
      katEnum === "VENTILASI" &&
      decoded.subLabel &&
      ["KIPAS", "COOLINGPAD", "CURTAIN", "DEFLECTOR"].includes(decoded.subLabel)
    ) {
      key = `VENTILASI:${decoded.subLabel}`;
    }

    const entry = byKey.get(key);
    if (entry && row.namaTugas) {
      entry.taskNames.push(String(row.namaTugas));
    }
  }

  return Array.from(byKey.values());
}
