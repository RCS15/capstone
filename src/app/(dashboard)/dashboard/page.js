import { Receipt, Wallet, Users, Target } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import DashboardBottom from "@/components/dashboard/DashboardBottom";
import { user, kpi, keuangan } from "@/data/dashboard";

export const metadata = { title: "Dashboard | Bali Puspa Laundry" };

const icons = { receipt: Receipt, wallet: Wallet, users: Users, target: Target };

export default function DashboardPage() {
  return (
    <div className="space-y-6 p-4 lg:p-8">
      <div>
        <h1 className="text-xl font-bold lg:text-2xl">Selamat pagi, {user.nama}</h1>
        <p className="mt-1 text-sm text-navy-600">Ada 18 transaksi siap antar hari ini.</p>
      </div>

      <section aria-label="Ringkasan hari ini" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {kpi.map((k) => (
          <StatCard key={k.label} {...k} icon={icons[k.icon]} />
        ))}
      </section>

      <section className="rounded-xl border border-line bg-white p-4 lg:p-5">
        <h2 className="text-base font-bold">Rekap keuangan</h2>
        <p className="text-xs text-navy-400">Periode Oktober 2024</p>
        <dl className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {keuangan.map((f) => (
            <div key={f.label} className="rounded-lg bg-surface p-3">
              <dt className="text-xs text-navy-600">{f.label}</dt>
              <dd className={`mt-1 text-base font-bold lg:text-lg ${f.tone}`}>{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <DashboardBottom />
    </div>
  );
}
