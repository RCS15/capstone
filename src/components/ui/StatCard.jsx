// Kartu angka. `tone`: "white" (default), "soft" (latar lavender), "mint" (latar hijau muda).
const tones = { white: "bg-white border border-line", soft: "bg-surface", mint: "bg-mint-soft" };

export default function StatCard({ label, value, unit, icon: Icon, tone = "white", valueClass = "", children }) {
  return (
    <div className={`rounded-xl p-4 ${tones[tone]}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">{label}</p>
        {Icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface text-ink">
            <Icon className="h-[18px] w-[18px]" aria-hidden />
          </span>
        )}
      </div>
      <p className={`mt-3 text-2xl font-bold tracking-tight ${valueClass}`}>
        {value}
        {unit && <span className="ml-1.5 text-base font-medium text-navy-600">{unit}</span>}
      </p>
      {children && <div className="mt-3 text-xs text-navy-600">{children}</div>}
    </div>
  );
}
