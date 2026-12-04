"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";

// Dialog dasar: tutup dengan Esc, klik latar, atau tombol X.
export default function Modal({ title, description, icon, onClose, footer, children, width = "max-w-xl" }) {
  const titleId = useId();
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className={`max-h-[90vh] w-full ${width} overflow-y-auto rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-start justify-between gap-4 px-6 pt-6">
          <div>
            {icon}
            <h2 id={titleId} className="text-lg font-bold text-ink">{title}</h2>
            {description && <p className="mt-1 text-sm text-navy-600">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1 text-navy-400 hover:bg-surface"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
        <div className="flex justify-end gap-3 rounded-b-2xl bg-surface/60 px-6 py-4">{footer}</div>
      </div>
    </div>
  );
}
