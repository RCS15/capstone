import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import MobileNav from "@/components/layout/MobileNav";

// Layout bersama halaman setelah login: Sidebar (desktop), Header, dan menu bawah (mobile).
// Penjaga rute (redirect jika belum login) ditambahkan saat backend tersambung.
export default function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-1">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 pb-20 lg:pb-0">{children}</main>
      </div>
      <MobileNav />
    </div>
  );
}
