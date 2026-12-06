import Image from "next/image";
import LogoutButton from "@/components/auth/LogoutButton";
import HeaderProfile from "./HeaderProfile";
import MobileMenu from "./MobileMenu";
import Today from "./Today";

export default function Header() {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:px-8 print:hidden">
      <div className="flex items-center gap-2.5">
        <MobileMenu />
        <Image src="/logo.png" alt="Bali Puspa Laundry" width={512} height={509} className="h-9 w-auto lg:hidden" />
        <p className="hidden text-sm text-navy-600 lg:block">
          Operasional <span className="text-navy-400">/</span> <span className="font-semibold text-navy-900">Pusat Kontrol Laundry</span>
        </p>
      </div>
      <div className="flex items-center gap-3 lg:gap-5">
        <Today />
        <HeaderProfile />
        <LogoutButton />
      </div>
    </header>
  );
}
