"use client";

import { useState, useEffect, useRef } from "react";
import { Bell } from "lucide-react";
import {
  getMyNotifications,
  markNotificationAsRead,
} from "@/app/dashboard/notifications/actions";
import Link from "next/link";

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Ambil data notifikasi saat komponen dimuat
  const fetchNotifs = async () => {
    const data = await getMyNotifications();
    setNotifications(data);
  };

  useEffect(() => {
    fetchNotifs();
    // Opsional: Poll setiap 30 detik untuk update real-time ringan
    const interval = setInterval(fetchNotifs, 30000);
    return () => clearInterval(interval);
  }, []);

  // Tutup dropdown jika klik di luar area
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleToggle = async () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      // Refresh data saat dropdown dibuka
      await fetchNotifs();
    }
  };

  const handleItemClick = async (id: string, link?: string | null) => {
    await markNotificationAsRead(id);
    setIsOpen(false);
    if (link) {
      window.location.href = link;
    }
  };

  const handleMarkAllRead = async () => {
    await markNotificationAsRead();
    setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Tombol Lonceng */}
      <button
        onClick={handleToggle}
        className="relative p-2.5 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-700 transition flex items-center justify-center shadow-sm"
        aria-label="Notifikasi"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Panel Dropdown Kecil */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden z-50 transform origin-top-right transition-all animate-in fade-in slide-in-from-top-2">
          {/* Header Panel */}
          <div className="px-5 py-4 bg-gradient-to-r from-gray-50 to-white border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                Notifikasi
              </h3>
              {unreadCount > 0 && (
                <span className="bg-red-100 text-[#800020] text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                  {unreadCount} baru
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-[11px] font-bold text-[#800020] hover:underline"
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          {/* List Notifikasi */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
            {notifications.length > 0 ? (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleItemClick(notif.id, notif.link)}
                  className={`p-4 transition cursor-pointer hover:bg-gray-50 flex gap-3 items-start ${
                    !notif.isRead ? "bg-red-50/40" : "bg-white"
                  }`}
                >
                  {!notif.isRead && (
                    <span className="w-2 h-2 rounded-full bg-[#800020] mt-1.5 shrink-0" />
                  )}
                  <div className="space-y-1 flex-1">
                    <p
                      className={`text-xs ${!notif.isRead ? "font-bold text-gray-900" : "font-semibold text-gray-700"}`}
                    >
                      {notif.title}
                    </p>
                    <p className="text-[11px] text-gray-500 leading-relaxed">
                      {notif.message}
                    </p>
                    <p className="text-[9px] text-gray-400 pt-0.5">
                      {new Date(notif.createdAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-12 text-center text-gray-400 text-xs">
                Tidak ada notifikasi saat ini.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
