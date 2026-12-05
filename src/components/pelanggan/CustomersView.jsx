"use client";

import { useMemo, useState } from "react";
import { Search, Download, Plus, Eye, Pencil, Trash2, ChevronDown, Users, Building2, User, BadgeCheck, TrendingUp } from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import Pagination from "@/components/ui/Pagination";
import CustomerFormModal from "./CustomerFormModal";
import DeleteCustomerModal from "./DeleteCustomerModal";
import Link from "next/link";
import { rupiah } from "@/data/pelanggan";
import { usePelanggan, setPelanggan } from "@/lib/pelangganStore";

const tabs = [
  { key: "Semua", label: "Semua (142)" },
  { key: "Villa", label: "Villa (38)" },
  { key: "Regular", label: "Spa (104)" }, // label mengikuti desain; datanya "Regular"
];
const select = "w-full appearance-none rounded-xl bg-surface px-4 py-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-ink/15";
const initials = (n) => n.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default function CustomersView() {
  const rows = usePelanggan();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("Semua");
  const [area, setArea] = useState("Semua");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null); // null | "new" | customer
  const [del, setDel] = useState(null);

  const areas = useMemo(() => [...new Set(rows.map((r) => r.area))], [rows]);
  const shown = useMemo(() => rows.filter((r) =>
    (tab === "Semua" || r.jenis === tab) && (area === "Semua" || r.area === area) &&
    (r.nama + r.pic + r.telepon).toLowerCase().includes(q.toLowerCase())), [rows, tab, area, q]);

  function save(data) {
    setPelanggan(data.id ? rows.map((r) => (r.id === data.id ? data : r))
      : [{ ...data, id: Date.now(), pic: data.jenis === "Villa" ? "PIC: -" : "Pelanggan Pribadi", area: "—", transaksi: 0, pengeluaran: 0 }, ...rows]);
    setForm(null);
  }

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Direktori klien &amp; mitra
          </p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">
            Data Pelanggan
          </h1>
          <p className="mt-1 text-sm text-navy-600">
            Kelola daftar mitra villa korporat, pelanggan reguler, dan riwayat kontrak layanan.
          </p>
        </div>
        <div className="flex gap-3">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"><Download className="h-4 w-4" aria-hidden /> Ekspor Data</button>
          <button type="button" onClick={() => setForm("new")} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" aria-hidden /> Tambah Pelanggan</button>
        </div>
      </header>

      <section aria-label="Statistik" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total pelanggan aktif" value="142" unit="Klien" icon={Users}>
          <span className="inline-flex items-center gap-1 rounded-full bg-mint-soft px-2 py-0.5 font-semibold text-ink"><TrendingUp className="h-3 w-3" aria-hidden /> +6 bulan ini</span>
        </StatCard>
        <StatCard label="Mitra villa B2B" value="38" unit="Villa" icon={Building2}><span className="font-semibold text-ink">Kontrak Aktif</span> · 26,8% porsi</StatCard>
        <StatCard label="Pelanggan reguler" value="104" unit="Pelanggan" icon={User}><span className="font-semibold text-ink">Walk-in &amp; Tamu</span> · 73,2% porsi</StatCard>
        <StatCard label="Rata-rata retensi" value="98,2%" icon={BadgeCheck}><span className="rounded-full bg-mint-soft px-2 py-0.5 font-semibold text-ink">Optimal</span> · SLA 99,1%</StatCard>
      </section>

      <section className="rounded-xl bg-white">
        <div className="space-y-4 p-4 lg:p-5">
          <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
            <label className="relative block">
              <span className="sr-only">Cari pelanggan</span>
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden />
              <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Cari nama pelanggan, nama villa, nomor telepon" className="w-full rounded-xl bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/15" />
            </label>
            <div className="relative lg:w-72">
              <select aria-label="Filter area" value={area} onChange={(e) => { setArea(e.target.value); setPage(1); }} className={select}>
                <option value="Semua">Semua Area</option>
                {areas.map((a) => <option key={a}>{a}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden />
            </div>
            <div className="relative lg:w-48">
              <select aria-label="Filter status" className={select}><option>Semua Status</option><option>Aktif</option><option>Nonaktif</option></select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" className="inline-flex rounded-xl bg-surface p-1">
              {tabs.map((t) => (
                <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); setPage(1); }} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === t.key ? "bg-white text-ink shadow-sm" : "text-navy-600"}`}>{t.label}</button>
              ))}
            </div>
            <p className="text-sm text-navy-600">Menampilkan {shown.length} data pelanggan</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>{["Nama pelanggan", "Alamat", "Nomor telepon", "Jenis pelanggan", "Total transaksi", "Total pengeluaran", "Aksi"].map((h) => <th key={h} scope="col" className="px-5 py-3.5 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.id} className="odd:bg-white even:bg-surface/40">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span aria-hidden className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-bold text-ink ${r.jenis === "Villa" ? "bg-mint-soft" : "bg-sky-100"}`}>{initials(r.nama)}</span>
                      <div><p className="font-semibold text-ink">{r.nama}</p><p className="text-xs text-navy-600">{r.pic}</p></div>
                    </div>
                  </td>
                  <td className="px-5 py-4"><p className="font-medium">{r.area}</p><p className="text-xs text-navy-600">{r.alamat}</p></td>
                  <td className="whitespace-nowrap px-5 py-4 font-medium">{r.telepon}</td>
                  <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${r.jenis === "Villa" ? "bg-mint-soft text-ink" : "bg-sky-100 text-sky-800"}`}>{r.jenis}</span></td>
                  <td className="px-5 py-4 text-right font-medium">{r.transaksi} Transaksi</td>
                  <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-ink">{rupiah(r.pengeluaran)}</td>
                  <td className="px-5 py-4">
                    <div className="flex gap-1 text-navy-600">
                      <Link href={`/pelanggan/${r.id}`} aria-label={`Lihat ${r.nama}`} className="rounded-lg p-2 hover:bg-surface"><Eye className="h-[18px] w-[18px]" /></Link>
                      <button type="button" aria-label={`Edit ${r.nama}`} onClick={() => setForm(r)} className="rounded-lg p-2 hover:bg-surface"><Pencil className="h-[18px] w-[18px]" /></button>
                      <button type="button" aria-label={`Hapus ${r.nama}`} onClick={() => setDel(r)} className="rounded-lg p-2 hover:bg-red-50 hover:text-danger"><Trash2 className="h-[18px] w-[18px]" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="px-5 py-12 text-center text-navy-600">Tidak ada pelanggan yang cocok dengan pencarian.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-navy-600">Menampilkan <b>1-{shown.length}</b> dari <b>142</b> pelanggan</p>
        <Pagination page={page} totalPages={21} onChange={setPage} />
      </footer>

      {form && <CustomerFormModal customer={form === "new" ? null : form} onSave={save} onClose={() => setForm(null)} />}
      {del && <DeleteCustomerModal customer={del} onClose={() => setDel(null)} onConfirm={() => { setPelanggan(rows.filter((r) => r.id !== del.id)); setDel(null); }} />}
    </div>
  );
}
