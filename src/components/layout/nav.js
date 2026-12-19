import { LayoutDashboard, ReceiptText, CirclePlus, Users, FileBarChart, LineChart, BookOpen } from "lucide-react";

// Sidebar desktop. `soon` = halaman belum dibuat. `children` = grup yang bisa dilipat.
export const sidebarNav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Transaksi",
    children: [
      { label: "Semua Transaksi", href: "/transaksi", icon: ReceiptText },
      { label: "Tambah Transaksi", href: "/transaksi/tambah", icon: CirclePlus },
    ],
  },
  { label: "Pelanggan & Villa", href: "/pelanggan", icon: Users },
  { label: "Rekapitulasi", href: "/rekapitulasi", icon: FileBarChart },
  { label: "Analisis Data", href: "/analitik", icon: LineChart },
  { label: "Katalog Layanan", href: "/katalog", icon: BookOpen },
];

// Menu bawah (mobile).
export const mobileNav = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Transaksi", href: "/transaksi", icon: ReceiptText },
  { label: "Pelanggan", href: "/pelanggan", icon: Users },
  { label: "Rekap", href: "/rekapitulasi", icon: FileBarChart },
  { label: "Analitik", href: "/analitik", icon: LineChart },
];

const allHrefs = [...sidebarNav.flatMap((i) => i.children ?? [i]), ...mobileNav].map((i) => i.href);

// Aktif jika path sama, atau path turunan yang tidak dimiliki menu lain yang lebih spesifik
// (mis. /transaksi/tambah hanya mengaktifkan "Tambah Transaksi", bukan "Semua Transaksi").
export function isActive(pathname, href) {
  if (pathname === href) return true;
  if (!pathname.startsWith(href + "/")) return false;
  return !allHrefs.some((h) => h !== href && h.startsWith(href + "/") && (pathname === h || pathname.startsWith(h + "/")));
}
