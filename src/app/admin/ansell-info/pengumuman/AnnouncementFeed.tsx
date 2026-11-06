"use client";

import { useMemo, useState } from "react";
import {
  Heart,
  MessageCircle,
  AtSign,
  Send,
  Bookmark,
  Share2,
  MoreHorizontal,
  Users,
  Building2,
  Globe2,
  Megaphone,
  MessageSquareText,
  ArrowUpDown,
  Trash2,
  X,
} from "lucide-react";

type CommentItem = {
  id: string;
  isi: string;
  createdAt: string;
  user: {
    id: string;
    nama: string;
    role: string;
  };
};

type LikeItem = {
  id: string;
  userId: string;
};

type Announcement = {
  id: string;
  judul: string;
  isi: string;
  targetMention: string;
  createdAt: string;
  likes: LikeItem[];
  comments: CommentItem[];
};

type Props = {
  announcements: Announcement[];
  currentUserId: string;
  deleteAction: (formData: FormData) => void | Promise<void>;
  toggleLikeAction: (formData: FormData) => void | Promise<void>;
  addCommentAction: (formData: FormData) => void | Promise<void>;
};

const targetLabel: Record<string, string> = {
  ALL: "Semua Teknisi",
  CAGES: "Divisi Cages",
  VENTILASI: "Divisi Ventilasi",
  ELECTRICAL: "Divisi Electrical",
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export default function AnnouncementFeed({
  announcements,
  currentUserId,
  deleteAction,
  toggleLikeAction,
  addCommentAction,
}: Props) {
  const [activeTab, setActiveTab] = useState("ALL");
  const [sortOrder, setSortOrder] = useState("NEWEST");
  const [savedPosts, setSavedPosts] = useState<string[]>([]);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
    {},
  );
  const [openComments, setOpenComments] = useState<string[]>([]);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  // FILTER DAN URUTAN POSTINGAN
  const filteredAnnouncements = useMemo(() => {
    let result = [...announcements];

    if (activeTab === "MENTION") {
      result = result.filter((item) => item.targetMention !== "ALL");
    } else if (activeTab === "POST") {
      result = result.filter((item) => item.targetMention === "ALL");
    }

    if (sortOrder === "OLDEST") {
      result.sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    } else {
      result.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    return result;
  }, [announcements, activeTab, sortOrder]);

  // SIMPAN POSTINGAN (Lokal)
  function toggleSave(id: string) {
    setSavedPosts((current) =>
      current.includes(id)
        ? current.filter((postId) => postId !== id)
        : [...current, id],
    );
  }

  // BUKA / TUTUP KOMENTAR
  function toggleComments(id: string) {
    setOpenComments((current) =>
      current.includes(id)
        ? current.filter((postId) => postId !== id)
        : [...current, id],
    );
  }

  // BAGIKAN POSTINGAN
  async function sharePost(item: Announcement) {
    const text = `${item.judul}\n\n${item.isi}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: item.judul,
          text,
        });
      } catch {
        // Pengguna membatalkan proses berbagi.
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      alert("Isi pengumuman berhasil disalin.");
    }
  }

  return (
    <div className="space-y-4">
      {/* FILTER FEED */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              activeTab === "ALL"
                ? "bg-gradient-to-r from-[#92002b] to-[#570016] text-white shadow-md"
                : "text-slate-500 hover:bg-slate-50 hover:text-[#850024]"
            }`}
          >
            <Globe2 size={15} />
            Semua
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("POST")}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              activeTab === "POST"
                ? "bg-gradient-to-r from-[#92002b] to-[#570016] text-white shadow-md"
                : "text-slate-500 hover:bg-slate-50 hover:text-[#850024]"
            }`}
          >
            <Megaphone size={15} />
            Pengumuman
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("MENTION")}
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
              activeTab === "MENTION"
                ? "bg-gradient-to-r from-[#92002b] to-[#570016] text-white shadow-md"
                : "text-slate-500 hover:bg-slate-50 hover:text-[#850024]"
            }`}
          >
            <AtSign size={15} />
            Mention Tim
          </button>
        </div>

        <label className="flex shrink-0 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
          <ArrowUpDown size={14} />
          <select
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            className="cursor-pointer bg-transparent font-semibold text-slate-700 outline-none"
          >
            <option value="NEWEST">Terbaru</option>
            <option value="OLDEST">Terlama</option>
          </select>
        </label>
      </div>

      {/* DAFTAR POSTINGAN */}
      {filteredAnnouncements.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#850024]">
            <MessageSquareText size={26} />
          </div>

          <h3 className="text-sm font-extrabold text-slate-800">
            Belum ada pengumuman
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
            Pengumuman yang diterbitkan akan muncul di sini dan dapat dilihat
            oleh tim sesuai target penerimanya.
          </p>
        </div>
      ) : (
        filteredAnnouncements.map((item) => {
          // Cek apakah user saat ini sudah menyukai postingan ini di database
          const isLiked = item.likes.some((l) => l.userId === currentUserId);
          const isSaved = savedPosts.includes(item.id);
          const isCommentOpen = openComments.includes(item.id);
          const isMenuOpen = openMenu === item.id;

          return (
            <article
              key={item.id}
              className="overflow-visible rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-rose-200 hover:shadow-md"
            >
              {/* HEADER POST */}
              <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a00032] to-[#500016] text-sm font-extrabold text-white shadow-sm ring-4 ring-rose-50">
                    AD
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-extrabold text-slate-900">
                        Administrator
                      </h3>

                      <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[10px] font-bold text-[#850024]">
                        Admin
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>{formatDate(item.createdAt)}</span>
                      <span>·</span>
                      <Globe2 size={12} />
                      <span>Dipublikasikan</span>
                    </div>
                  </div>
                </div>

                {/* MENU POSTINGAN */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setOpenMenu(isMenuOpen ? null : item.id)}
                    aria-label="Menu pengumuman"
                    className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <MoreHorizontal size={21} />
                  </button>

                  {isMenuOpen && (
                    <div className="absolute right-0 top-10 z-20 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                      <form action={deleteAction}>
                        <input type="hidden" name="id" value={item.id} />

                        <button
                          type="submit"
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          <Trash2 size={15} />
                          Hapus pengumuman
                        </button>
                      </form>

                      <button
                        type="button"
                        onClick={() => setOpenMenu(null)}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-semibold text-slate-500 hover:bg-slate-50"
                      >
                        <X size={15} />
                        Tutup
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ISI POST */}
              <div className="px-5 pb-4 sm:px-6">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-100 bg-rose-50 px-3 py-1.5 text-[10px] font-bold text-[#850024]">
                    {item.targetMention === "ALL" ? (
                      <Users size={12} />
                    ) : (
                      <Building2 size={12} />
                    )}
                    Mention:{" "}
                    {targetLabel[item.targetMention] ?? item.targetMention}
                  </span>
                </div>

                <h4 className="mb-2 flex items-start gap-2 text-base font-extrabold leading-snug text-slate-900">
                  <Megaphone
                    size={18}
                    className="mt-0.5 shrink-0 text-[#a00032]"
                  />
                  {item.judul}
                </h4>

                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                  {item.isi}
                </p>
              </div>

              {/* RINGKASAN INTERAKSI */}
              <div className="mx-5 flex items-center justify-between border-t border-slate-100 py-3 text-[11px] text-slate-400 sm:mx-6">
                <div className="flex items-center gap-2">
                  {item.likes.length > 0 && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                      <Heart size={11} fill="currentColor" />
                    </span>
                  )}
                  <span>
                    {item.likes.length > 0
                      ? `${item.likes.length} orang menyukai ini`
                      : "Belum ada reaksi"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleComments(item.id)}
                  className="hover:text-[#850024]"
                >
                  {item.comments.length} komentar
                </button>
              </div>

              {/* AKSI POST (LIKE & KOMENTAR DENGAN SERVER ACTION) */}
              <div className="mx-5 grid grid-cols-3 border-y border-slate-100 py-1 sm:mx-6">
                {/* TOMBOL LIKE */}
                <form action={toggleLikeAction} className="flex">
                  <input type="hidden" name="announcementId" value={item.id} />
                  <input type="hidden" name="userId" value={currentUserId} />
                  <button
                    type="submit"
                    className={`flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition hover:bg-rose-50 ${
                      isLiked ? "text-rose-600" : "text-slate-500"
                    }`}
                  >
                    <Heart size={17} fill={isLiked ? "currentColor" : "none"} />
                    Suka
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => toggleComments(item.id)}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition hover:bg-rose-50 ${
                    isCommentOpen ? "text-[#850024]" : "text-slate-500"
                  }`}
                >
                  <MessageCircle size={17} />
                  Komentar
                </button>

                <button
                  type="button"
                  onClick={() => sharePost(item)}
                  className="flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-slate-500 transition hover:bg-rose-50 hover:text-[#850024]"
                >
                  <Share2 size={17} />
                  Bagikan
                </button>
              </div>

              {/* SIMPAN POST */}
              <div className="flex justify-end px-5 pt-2 sm:px-6">
                <button
                  type="button"
                  onClick={() => toggleSave(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
                    isSaved
                      ? "bg-rose-50 text-[#850024]"
                      : "text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                  }`}
                >
                  <Bookmark
                    size={14}
                    fill={isSaved ? "currentColor" : "none"}
                  />
                  {isSaved ? "Tersimpan" : "Simpan"}
                </button>
              </div>

              {/* AREA KOMENTAR (TERHUBUNG KE DATABASE) */}
              {isCommentOpen && (
                <div className="space-y-3 px-5 pb-5 pt-2 sm:px-6">
                  {item.comments.map((comment) => (
                    <div key={comment.id} className="flex items-start gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-extrabold text-slate-600">
                        {comment.user.nama
                          ? comment.user.nama.substring(0, 2).toUpperCase()
                          : "US"}
                      </div>

                      <div className="min-w-0 flex-1 rounded-2xl bg-slate-50 px-4 py-2.5">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800">
                            {comment.user.nama}
                            <span className="ml-1.5 text-[9px] font-normal text-slate-400">
                              ({comment.user.role})
                            </span>
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {formatDate(comment.createdAt)}
                          </span>
                        </div>

                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600">
                          {comment.isi}
                        </p>
                      </div>
                    </div>
                  ))}

                  {/* FORM INPUT KOMENTAR DENGAN SERVER ACTION */}
                  <form
                    action={async (formData) => {
                      await addCommentAction(formData);
                      // Reset input setelah dikirim
                      setCommentInputs((current) => ({
                        ...current,
                        [item.id]: "",
                      }));
                    }}
                    className="flex items-center gap-2 pt-2"
                  >
                    <input
                      type="hidden"
                      name="announcementId"
                      value={item.id}
                    />
                    <input type="hidden" name="userId" value={currentUserId} />

                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a00032] to-[#500016] text-[10px] font-bold text-white">
                      AD
                    </div>

                    <div className="flex min-w-0 flex-1 items-center rounded-full border border-slate-200 bg-white px-4 py-1.5 transition focus-within:border-[#850024] focus-within:ring-4 focus-within:ring-rose-900/5">
                      <input
                        name="isi"
                        value={commentInputs[item.id] ?? ""}
                        onChange={(event) =>
                          setCommentInputs((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }))
                        }
                        placeholder="Tulis komentar..."
                        className="min-w-0 flex-1 bg-transparent py-1 text-xs text-slate-700 outline-none placeholder:text-slate-400"
                        required
                      />

                      <button
                        type="button"
                        title="Mention"
                        onClick={() =>
                          setCommentInputs((current) => ({
                            ...current,
                            [item.id]: `${current[item.id] ?? ""}@`,
                          }))
                        }
                        className="rounded-full p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-[#850024]"
                      >
                        <AtSign size={16} />
                      </button>

                      <button
                        type="submit"
                        disabled={!(commentInputs[item.id] ?? "").trim()}
                        aria-label="Kirim komentar"
                        className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#92002b] to-[#570016] text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </article>
          );
        })
      )}
    </div>
  );
}
