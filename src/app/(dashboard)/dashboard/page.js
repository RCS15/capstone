import { Receipt, Wallet, Users, Target } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import { user, kpi, keuangan, transaksi, statusTone } from "@/data/dashboard";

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

      <section className="rounded-xl border border-line bg-white">
        <div className="px-4 pt-4 lg:px-5">
          <h2 className="text-base font-bold">Transaksi terbaru</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="mt-3 w-full min-w-[640px] text-left text-sm">
            <thead className="border-y border-line bg-surface text-xs text-navy-600">
              <tr>
                {["No. nota", "Pelanggan", "Tipe", "Item", "Total", "Status"].map((h) => (
                  <th key={h} scope="col" className="px-4 py-2.5 font-medium lg:px-5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {transaksi.map((t) => (
                <tr key={t.id}>
                  <td className="px-4 py-3 font-medium lg:px-5">#{t.id}</td>
                  <td className="px-4 py-3 lg:px-5">{t.pelanggan}</td>
                  <td className="px-4 py-3 lg:px-5">{t.tipe}</td>
                  <td className="px-4 py-3 lg:px-5">{t.item}</td>
                  <td className="px-4 py-3 font-semibold lg:px-5">{t.total}</td>
                  <td className="px-4 py-3 lg:px-5"><Badge tone={statusTone[t.status]}>{t.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
