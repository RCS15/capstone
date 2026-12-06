"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { sidebarNav, isActive } from "./nav";

const BASE_ITEM_CLASS = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition";

function NavItem({ item, pathname, onNavigate }) {
  const { label, href, icon: Icon, soon } = item;
  if (soon) {
    return (
      <span aria-disabled="true" className={`${BASE_ITEM_CLASS} cursor-not-allowed text-navy-400`}>
        {Icon && <Icon className="h-[18px] w-[18px]" aria-hidden />} {label}
      </span>
    );
  }
  const active = isActive(pathname, href);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`${BASE_ITEM_CLASS} focus-visible:outline-2 focus-visible:outline-brand-600 ${active ? "bg-brand-600 text-white" : "text-navy-600 hover:bg-brand-50"
        }`}
    >
      {Icon && <Icon className="h-[18px] w-[18px]" aria-hidden />} {label}
    </Link>
  );
}

function NavGroup({ item, pathname, onNavigate }) {
  const [open, setOpen] = useState(true);
  const hasActiveChild = item.children.some((child) => isActive(pathname, child.href));

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`${BASE_ITEM_CLASS} w-full justify-between focus-visible:outline-2 focus-visible:outline-brand-600 ${hasActiveChild ? "text-brand-600 hover:bg-brand-50" : "text-navy-600 hover:bg-brand-50"
          }`}
      >
        <span>{item.label}</span>
        <ChevronDown
          className={`h-4 w-4 transition-transform ${open ? "rotate-0" : "-rotate-90"}`}
          aria-hidden
        />
      </button>
      {open && (
        <div className="ml-3 flex flex-col gap-1 border-l border-line pl-2">
          {item.children.map((child) => (
            <NavItem key={child.href} item={child} pathname={pathname} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

export function SidebarNav({ onNavigate }) {
  const pathname = usePathname();
  return (
    <>
      <p className="px-5 pb-2 pt-3 text-xs font-medium text-navy-400">Menu operasional</p>
      <nav aria-label="Menu utama" className="flex flex-col gap-1 px-3">
        {sidebarNav.map((item) =>
          item.children ? (
            <NavGroup key={item.label} item={item} pathname={pathname} onNavigate={onNavigate} />
          ) : (
            <NavItem key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
          )
        )}
      </nav>
    </>
  );
}

export default function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-white lg:flex print:hidden">
      <div className="flex items-center gap-3 px-5 py-5">
        <Image src="/logo.png" alt="" width={512} height={509} className="h-11 w-auto" />
        <div className="leading-tight">
          <p className="text-sm font-bold">Bali Puspa Laundry</p>
          <p className="text-xs text-navy-400">Management System</p>
        </div>
      </div>
      <SidebarNav />
    </aside>
  );
}
