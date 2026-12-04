import Image from "next/image";
import { Bell } from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";
import MobileMenu from "./MobileMenu";
import Today from "./Today";

export default function Header() {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:px-8">
      <div className="flex items-center gap-2.5">
        <MobileMenu />
        <Image src="/logo.png" alt="Bali Puspa Laundry" width={512} height={509} className="h-9 w-auto lg:hidden" />
        <p className="hidden text-sm text-navy-600 lg:block">
          Operasional <span className="text-navy-400">/</span> <span className="font-semibold text-navy-900">Pusat Kontrol Laundry</span>
        </p>
      </div>
      <div className="flex items-center gap-3 lg:gap-5">
        <Today />
        <button type="button" aria-label="Notifikasi" className="relative grid h-9 w-9 place-items-center rounded-full text-navy-600 hover:bg-brand-50">
          <Bell className="h-5 w-5" aria-hidden />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger" />
        </button>
        <div className="hidden text-right leading-tight sm:block">
          <p className="text-sm font-semibold">Ni Putu Ayu</p>
          <p className="text-xs text-navy-400">Head of Operations</p>
        </div>
        <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white">NP</span>
        <LogoutButton />
      </div>
    </header>
  );
}
