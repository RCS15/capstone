"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

function getVisiblePages(page, totalPages) {
  if (totalPages <= 0) return [];
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (page <= 3) return [1, 2, 3, "…", totalPages];
  if (page >= totalPages - 2) return [1, "…", totalPages - 2, totalPages - 1, totalPages];
  return [1, "…", page - 1, page, page + 1, "…", totalPages];
}

export default function Pagination({ page, totalPages, onChange }) {
  const pages = getVisiblePages(page, totalPages);
  const btn = "grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-medium";

  return (
    <nav aria-label="Halaman" className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label="Sebelumnya"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={`${btn} bg-white text-navy-600 disabled:opacity-40`}
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((p, i) =>
        p === "…" ? (
          <span key={`ellipsis-${i}`} className="px-1 text-navy-400">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? "page" : undefined}
            onClick={() => onChange(p)}
            className={`${btn} ${p === page ? "bg-ink text-white" : "bg-white text-navy-600 hover:bg-white/70"}`}
          >
            {p}
          </button>
        )
      )}
      <button
        type="button"
        aria-label="Berikutnya"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={`${btn} bg-white text-navy-600 disabled:opacity-40`}
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
