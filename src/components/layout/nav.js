import { LayoutDashboard, ReceiptText, FilePlus2, Users, FileBarChart, LineChart, BookOpen } from "lucide-react";

// Menu sidebar (desktop). `soon` = halaman belum dibuat.
export const sidebarNav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Semua Transaksi", href: "/transaksi", icon: ReceiptText },
  { label: "Tambah Transaksi", href: "/transaksi/tambah", icon: FilePlus2, soon: true },
  { label: "Pelanggan & Villa", href: "/pelanggan", icon: Users },
  { label: "Rekapitulasi", href: "/rekapitulasi", icon: FileBarChart },
  { label: "Analisis Data", href: "/analitik", icon: LineChart },
  { label: "Katalog Layanan", href: "/katalog", icon: BookOpen, soon: true },
];

// Menu bawah (mobile), sesuai desain mobile.
export const mobileNav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transaksi", href: "/transaksi", icon: ReceiptText },
  { label: "Pelanggan", href: "/pelanggan", icon: Users },
  { label: "Rekap", href: "/rekapitulasi", icon: FileBarChart },
  { label: "Analitik", href: "/analitik", icon: LineChart },
];

export function isActive(pathname, href) {
  return pathname === href || pathname.startsWith(href + "/");
}
