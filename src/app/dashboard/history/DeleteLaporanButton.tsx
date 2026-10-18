"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteLaporanHarian } from "@/app/actions/laporan";

export default function DeleteLaporanButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleDelete = () => {
    if (!confirm("Apakah Anda yakin ingin menghapus laporan ini?")) return;

    startTransition(async () => {
      const res = await deleteLaporanHarian(id);
      if (res.success) {
        router.refresh();
      } else {
        alert("Gagal menghapus laporan.");
      }
    });
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 px-3.5 py-2 rounded-xl transition disabled:opacity-50"
    >
      <Trash2 className="w-3.5 h-3.5" />
      {isPending ? "Menghapus..." : "Hapus"}
    </button>
  );
}
