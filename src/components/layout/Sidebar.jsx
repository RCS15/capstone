"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { sidebarNav, isActive } from "./nav";

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white lg:flex">
      <div className="flex items-center gap-3 px-5 py-5">
        <Image src="/logo.png" alt="" width={512} height={509} className="h-11 w-auto" />
        <div className="leading-tight">
          <p className="text-sm font-bold">Bali Puspa Laundry</p>
          <p className="text-xs text-navy-400">Management System</p>
        </div>
      </div>
      <p className="px-5 pb-2 pt-3 text-xs font-medium text-navy-400">Menu operasional</p>
      <nav aria-label="Menu utama" className="flex flex-col gap-1 px-3">
        {sidebarNav.map(({ label, href, icon: Icon, soon }) => {
          const base = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition";
          if (soon)
            return (
              <span key={href} aria-disabled="true" className={`${base} cursor-not-allowed text-navy-400`}>
                <Icon className="h-[18px] w-[18px]" aria-hidden /> {label}
              </span>
            );
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`${base} focus-visible:outline-2 focus-visible:outline-brand-600 ${
                active ? "bg-brand-600 text-white" : "text-navy-600 hover:bg-brand-50"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden /> {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
