import type { Metadata } from "next";
import LoadingScreen from "@/components/LoadingScreen";
import "./globals.css";

export const metadata: Metadata = {
  title: "AnsellLapor - Technician Work System",
  description: "Aplikasi pelaporan kerja teknisi Ansell",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="bg-slate-900 text-slate-100 antialiased selection:bg-[#800020] selection:text-white">
        <LoadingScreen />
        {children}
      </body>
    </html>
  );
}
