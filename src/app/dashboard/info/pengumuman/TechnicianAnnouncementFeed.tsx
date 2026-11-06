"use client";

import { useMemo, useState, useOptimistic, startTransition } from "react";
import {
  Megaphone,
  Heart,
  MessageCircle,
  Send,
  Users,
  Globe,
  Clock3,
  Search,
  ChevronDown,
  AtSign,
  ShieldCheck,
  BellRing,
  ThumbsUp,
  X,
} from "lucide-react";

interface CommentItem {
  id: string;
  isi: string;
  createdAt: string;
  user: {
    id: string;
    nama: string;
    role: string;
  };
}

interface LikeItem {
  id: string;
  userId: string;
}

interface Announcement {
  id: string;
  judul: string;
  isi: string;
  targetMention: string;
  createdAt: string;
  likes: LikeItem[];
  comments: CommentItem[];
}

interface Props {
  announcements: Announcement[];
  currentUserId: string;
  technicianName: string;
  technicianDivision: string;
  toggleLikeAction: (formData: FormData) => void | Promise<void>;
  addCommentAction: (formData: FormData) => void | Promise<void>;
}

export default function TechnicianAnnouncementFeed({
  announcements,
  currentUserId,
  technicianName,
  technicianDivision,
  toggleLikeAction,
  addCommentAction,
}: Props) {
  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("newest");

  const [savedPosts, setSavedPosts] = useState<string[]>([]);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>(
    {},
  );
  const [openComments, setOpenComments] = useState<string[]>([]);

  // Optimistic state untuk membuat tombol like langsung responsif tanpa delay
  const [optimisticAnnouncements, setOptimisticAnnouncements] = useOptimistic(
    announcements,
    (state, announcementIdToToggle: string) => {
      return state.map((item) => {
        if (item.id === announcementIdToToggle) {
          const isCurrentlyLiked = item.likes.some(
            (l) => l.userId && l.userId === currentUserId,
          );

          let updatedLikes = [...item.likes];
          if (isCurrentlyLiked) {
            updatedLikes = updatedLikes.filter(
              (l) => l.userId !== currentUserId,
            );
          } else {
            updatedLikes.push({
              id: "temp-id-" + Date.now(),
              userId: currentUserId,
            });
          }

          return { ...item, likes: updatedLikes };
        }
        return item;
      });
    },
  );

  const filteredAnnouncements = useMemo(() => {
    let result = [...optimisticAnnouncements];

    if (activeTab === "MENTION") {
      result = result.filter(
        (item) =>
          item.targetMention === technicianDivision ||
          item.targetMention === "ALL",
      );
    } else if (activeTab === "ANNOUNCEMENT") {
      result = result.filter((item) => item.targetMention === "ALL");
    }

    if (search.trim()) {
      const keyword = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.judul.toLowerCase().includes(keyword) ||
          item.isi.toLowerCase().includes(keyword),
      );
    }

    result.sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();

      return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [
    optimisticAnnouncements,
    activeTab,
    search,
    sortOrder,
    technicianDivision,
  ]);

  const toggleSave = (id: string) => {
    setSavedPosts((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const toggleComments = (id: string) => {
    setOpenComments((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const formatDate = (date: string) => {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(date));
  };

  const getTargetLabel = (target: string) => {
    if (target === "ALL") return "Semua Teknisi";
    if (target === "CAGES") return "Team Cages";
    if (target === "VENTILASI") return "Team Ventilasi";
    if (target === "ELECTRICAL") return "Team Electrical";
    return target;
  };

  return (
    <main className="space-y-6 pb-10 font-sans">
      {/* HERO BANNER */}
      <section className="relative isolate overflow-hidden rounded-[26px] bg-gradient-to-r from-[#39000f] via-[#850024] to-[#480014] px-6 py-8 text-white shadow-xl md:px-9 md:py-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />
        <div className="pointer-events-none absolute -bottom-36 right-1/3 h-72 w-72 rounded-full border-[30px] border-white/[0.04]" />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-rose-200">
            <Megaphone size={32} />
          </div>

          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-rose-200">
              <BellRing size={13} />
              Ansell Info Hub
            </div>

            <h1 className="text-2xl font-black tracking-tight md:text-3xl">
              Pengumuman & Informasi Tim
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-rose-100/80">
              Pantau informasi, instruksi kerja, dan pemberitahuan resmi dari
              Administrator ANSELLAPOR.
            </p>
          </div>
        </div>
      </section>

      {/* WELCOME / INFO */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-rose-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-[#850024]">
            <ShieldCheck size={22} />
          </div>

          <div>
            <p className="text-sm font-extrabold text-slate-800">
              Halo, {technicianName}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Informasi resmi untuk {technicianDivision || "Teknisi"}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-full bg-rose-50 px-3 py-2 text-xs font-bold text-[#850024] sm:self-auto">
          <Users size={15} />
          {technicianDivision || "Teknisi"}
        </div>
      </section>

      {/* FEED HEADER */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-black text-slate-900">
              <Megaphone size={21} className="text-[#850024]" />
              Feed Pengumuman
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pengumuman terbaru yang diterbitkan oleh Administrator.
            </p>
          </div>

          <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm">
            {filteredAnnouncements.length} Pengumuman
          </div>
        </div>

        {/* FILTER TOOLBAR */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[
                { id: "ALL", label: "Semua", icon: Globe },
                { id: "ANNOUNCEMENT", label: "Pengumuman", icon: Megaphone },
                { id: "MENTION", label: "Mention Saya", icon: AtSign },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                      active
                        ? "bg-gradient-to-r from-[#92002b] to-[#590017] text-white shadow-md"
                        : "bg-slate-50 text-slate-600 hover:bg-rose-50 hover:text-[#850024]"
                    }`}
                  >
                    <Icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1 sm:w-56">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari pengumuman..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-[#850024] focus:bg-white focus:ring-2 focus:ring-rose-900/10"
                />
              </div>

              <div className="relative">
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3 pr-9 text-xs font-semibold text-slate-600 outline-none focus:border-[#850024] sm:w-auto"
                >
                  <option value="newest">Terbaru</option>
                  <option value="oldest">Terlama</option>
                </select>
                <ChevronDown
                  size={14}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ANNOUNCEMENT LIST */}
        <div className="space-y-4">
          {filteredAnnouncements.length === 0 ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-5 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-[#850024]">
                <BellRing size={26} />
              </div>

              <h3 className="text-sm font-extrabold text-slate-800">
                Belum ada pengumuman
              </h3>

              <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
                Belum ada informasi yang sesuai dengan filter ini. Silakan
                periksa kembali nanti.
              </p>
            </div>
          ) : (
            filteredAnnouncements.map((item) => {
              const isLiked = item.likes.some(
                (l) => l.userId && l.userId === currentUserId,
              );
              const isSaved = savedPosts.includes(item.id);
              const isCommentOpen = openComments.includes(item.id);

              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-sm transition hover:border-rose-200 hover:shadow-lg"
                >
                  {/* POST HEADER */}
                  <div className="flex items-start justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a40032] to-[#4d0016] text-sm font-black text-white ring-4 ring-rose-50">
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
                          <Clock3 size={12} />
                          <span>{formatDate(item.createdAt)}</span>
                          <span>·</span>
                          <Globe size={12} />
                          <span>Dipublikasikan</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* TARGET MENTION */}
                  <div className="px-5 sm:px-6">
                    <div className="inline-flex items-center gap-2 rounded-full border border-rose-100 bg-rose-50 px-3 py-2 text-[11px] font-bold text-[#850024]">
                      <Users size={14} />
                      Mention: {getTargetLabel(item.targetMention)}
                    </div>
                  </div>

                  {/* POST CONTENT */}
                  <div className="px-5 pb-5 pt-4 sm:px-6">
                    <h4 className="flex items-start gap-2 text-base font-extrabold leading-snug text-slate-900 sm:text-lg">
                      <Megaphone
                        size={19}
                        className="mt-0.5 shrink-0 text-[#850024]"
                      />
                      {item.judul}
                    </h4>

                    <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                      {item.isi}
                    </p>
                  </div>

                  {/* REACTION SUMMARY */}
                  <div className="mx-5 flex items-center justify-between border-b border-slate-100 py-3 text-xs text-slate-400 sm:mx-6">
                    <div className="flex items-center gap-2">
                      {item.likes.length > 0 && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                          <Heart size={12} fill="currentColor" />
                        </span>
                      )}
                      <span>
                        {item.likes.length > 0
                          ? `${item.likes.length} orang menyukai pengumuman ini`
                          : "Belum ada reaksi"}
                      </span>
                    </div>

                    <button
                      onClick={() => toggleComments(item.id)}
                      className="transition hover:text-[#850024]"
                    >
                      {item.comments.length} komentar
                    </button>
                  </div>

                  {/* ACTIONS (LIKE DENGAN INSTANT OPTIMISTIC UPDATE) */}
                  <div className="mx-5 grid grid-cols-3 border-b border-slate-100 py-1 sm:mx-6">
                    <form
                      action={async (formData) => {
                        startTransition(async () => {
                          setOptimisticAnnouncements(item.id);
                          await toggleLikeAction(formData);
                        });
                      }}
                      className="flex"
                    >
                      <input
                        type="hidden"
                        name="announcementId"
                        value={item.id}
                      />
                      <input
                        type="hidden"
                        name="userId"
                        value={currentUserId}
                      />
                      <button
                        type="submit"
                        className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition hover:bg-rose-50 ${
                          isLiked ? "text-rose-600" : "text-slate-500"
                        }`}
                      >
                        <Heart
                          size={18}
                          fill={isLiked ? "currentColor" : "none"}
                        />
                        Suka
                      </button>
                    </form>

                    <button
                      onClick={() => toggleComments(item.id)}
                      className={`flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition hover:bg-rose-50 ${
                        isCommentOpen ? "text-[#850024]" : "text-slate-500"
                      }`}
                    >
                      <MessageCircle size={18} />
                      Komentar
                    </button>

                    <button
                      onClick={() => toggleSave(item.id)}
                      className={`flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition hover:bg-rose-50 ${
                        isSaved ? "text-[#850024]" : "text-slate-500"
                      }`}
                    >
                      <ThumbsUp size={17} />
                      {isSaved ? "Disimpan" : "Simpan"}
                    </button>
                  </div>

                  {/* COMMENT SECTION (DENGAN SERVER ACTION) */}
                  {isCommentOpen && (
                    <div className="space-y-4 bg-slate-50/70 px-5 py-4 sm:px-6">
                      {item.comments.length > 0 && (
                        <div className="space-y-3">
                          {item.comments.map((comment) => (
                            <div
                              key={comment.id}
                              className="flex items-start gap-2.5"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-black text-slate-600">
                                {comment.user.nama
                                  ? comment.user.nama
                                      .split(" ")
                                      .map((part) => part[0])
                                      .slice(0, 2)
                                      .join("")
                                      .toUpperCase()
                                  : "US"}
                              </div>

                              <div className="min-w-0 flex-1 rounded-2xl bg-white px-4 py-3 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-extrabold text-slate-800">
                                    {comment.user.nama}
                                    <span className="ml-1 text-[9px] font-normal text-slate-400">
                                      ({comment.user.role})
                                    </span>
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {formatDate(comment.createdAt)}
                                  </span>
                                </div>

                                <p className="mt-1 whitespace-pre-line text-xs leading-relaxed text-slate-600">
                                  {comment.isi}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* INPUT KOMENTAR DENGAN SERVER ACTION */}
                      <form
                        action={async (formData) => {
                          await addCommentAction(formData);
                          setCommentInputs((previous) => ({
                            ...previous,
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
                        <input
                          type="hidden"
                          name="userId"
                          value={currentUserId}
                        />

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#850024] text-[10px] font-black text-white">
                          {technicianName
                            .split(" ")
                            .map((part) => part[0])
                            .slice(0, 2)
                            .join("")
                            .toUpperCase()}
                        </div>

                        <div className="flex min-w-0 flex-1 items-center rounded-full border border-slate-200 bg-white px-4 py-1.5 shadow-sm focus-within:border-[#850024] focus-within:ring-2 focus-within:ring-rose-900/10">
                          <input
                            name="isi"
                            value={commentInputs[item.id] ?? ""}
                            onChange={(e) =>
                              setCommentInputs((previous) => ({
                                ...previous,
                                [item.id]: e.target.value,
                              }))
                            }
                            placeholder="Tulis komentar..."
                            className="min-w-0 flex-1 bg-transparent py-1 text-xs text-slate-700 outline-none placeholder:text-slate-400"
                            required
                          />

                          {commentInputs[item.id] && (
                            <button
                              type="button"
                              onClick={() =>
                                setCommentInputs((previous) => ({
                                  ...previous,
                                  [item.id]: "",
                                }))
                              }
                              className="ml-2 text-slate-400 hover:text-rose-600"
                              aria-label="Hapus teks komentar"
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>

                        <button
                          type="submit"
                          disabled={!commentInputs[item.id]?.trim()}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-[#92002b] to-[#590017] text-white shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Kirim komentar"
                        >
                          <Send size={16} />
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
