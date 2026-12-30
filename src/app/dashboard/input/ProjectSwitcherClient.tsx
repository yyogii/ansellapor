"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

interface ProjectOption {
  id: string;
  label: string;
}

export default function ProjectSwitcherClient({
  projects,
  selectedProjectId,
}: {
  projects: ProjectOption[];
  selectedProjectId: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(selectedProjectId);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setValue(selectedProjectId);
  }, [selectedProjectId]);

  function switchProject(nextProjectId: string) {
    if (!nextProjectId) return;
    setValue(nextProjectId);

    startTransition(() => {
      router.replace(
        `/dashboard/input?projectId=${encodeURIComponent(nextProjectId)}`,
        { scroll: false },
      );
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-end">
      <div className="w-full flex-1">
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">
          Project Anda
        </label>
        <div className="relative">
          <select
            name="projectIdDisplay"
            value={value}
            onChange={(e) => switchProject(e.target.value)}
            required
            className="w-full bg-gray-50/50 border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-800 focus:bg-white focus:ring-2 focus:ring-[#800020]/20 focus:border-[#800020] transition outline-none cursor-pointer appearance-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-4 top-3.5 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      <button
        type="button"
        onClick={() => switchProject(value)}
        className="w-full sm:w-auto bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-2xl text-xs font-bold transition shrink-0 shadow-sm active:scale-95 cursor-pointer"
      >
        {isPending ? "Sinkron..." : "Muat Project"}
      </button>
    </div>
  );
}
