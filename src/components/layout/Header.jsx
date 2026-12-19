import Image from "next/image";
import LogoutButton from "@/components/auth/LogoutButton";
import HeaderProfile from "./HeaderProfile";
import MobileMenu from "./MobileMenu";
import Today from "./Today";

export default function Header() {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-line bg-white/95 px-4 py-3 shadow-[0_1px_8px_rgba(15,39,71,0.06)] backdrop-blur-md sm:px-6 lg:px-8 print:hidden">
      <div className="flex min-w-0 items-center gap-3">
        <MobileMenu />
        <Image
          src="/logo.png"
          alt="Bali Puspa Laundry"
          width={512}
          height={509}
          className="h-8 w-auto lg:hidden"
        />
        <p className="hidden min-w-0 text-xs text-navy-500 lg:block">
          Operasional
          <span className="mx-2 text-navy-300">/</span>
          <span className="font-semibold text-navy-900">
            Pusat Kontrol Laundry
          </span>
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2.5 sm:gap-4 lg:gap-5">
        <div className="hidden items-center rounded-full border border-line bg-surface px-3 py-2 md:flex">
          <Today />
        </div>
        <div className="flex items-center gap-2.5 sm:border-l sm:border-line sm:pl-4">
          <HeaderProfile />
        </div>
        <div className="border-l border-line pl-2 sm:pl-4">
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
