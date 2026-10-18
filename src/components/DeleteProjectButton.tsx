"use client";

import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { deleteProject } from "@/app/actions/project"; // Sesuaikan path action Anda
import { useRouter } from "next/navigation";

export default function DeleteProjectButton({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleDelete = async () => {
    if (
      confirm(
        `Apakah Anda yakin ingin menghapus project "${projectName}"? Data yang terhapus tidak dapat dikembalikan.`,
      )
    ) {
      setIsDeleting(true);
      const res = await deleteProject(projectId);
      setIsDeleting(false);

      if (res.success) {
        router.refresh();
      } else {
        alert(res.message);
      }
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isDeleting}
      className="p-3 rounded-2xl border border-rose-200/80 bg-rose-50/40 hover:bg-rose-100/60 text-rose-700 transition-all shadow-2xs hover:scale-105 disabled:opacity-50"
      title="Hapus Project"
    >
      {isDeleting ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
    </button>
  );
}
