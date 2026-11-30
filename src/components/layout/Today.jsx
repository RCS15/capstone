"use client";

// Tanggal dihitung di browser; suppressHydrationWarning mencegah peringatan beda zona waktu server/browser.
export default function Today() {
  const text = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  return (
    <time suppressHydrationWarning className="hidden text-sm text-navy-600 md:block">
      {text}
    </time>
  );
}
