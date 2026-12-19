"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mobileNav, isActive } from "./nav";

export default function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      {mobileNav.map(({ label, href, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${active ? "text-brand-600" : "text-navy-400"}`}
          >
            <Icon className="h-5 w-5" aria-hidden /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
