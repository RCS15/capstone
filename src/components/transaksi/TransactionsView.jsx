"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, CalendarDays, ChevronDown, Plus, ScanLine, Download, Building2, User, Eye, Printer, RefreshCw, Files, WashingMachine, Shirt, Truck } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { statusList, statusTone } from "@/data/transaksi";
import { useTransaksi } from "@/lib/transaksiStore";
import { rupiah } from "@/data/pelanggan";

const stats = [
  { label: "Total aktif", value: 28, unit: "Nota", chip: "Live", icon: Files, box: "bg-surface" },
  { label: "Dalam cuci", value: 12, unit: "Order", chip: "Mesin Aktif", icon: WashingMachine, box: "bg-sky-100" },
  { label: "Setrika & packing", value: 9, unit: "Siap Pack", chip: "QC Passed", icon: Shirt, box: "bg-surface" },
  { label: "Siap dikirim", value: 7, unit: "Rute", chip: "Dispatch Ready", icon: Truck, box: "bg-mint-soft" },
];
const tabs = [
  { key: "Semua", label: "Semua (842)" },
  { key: "Villa", label: "Villa (520)" },
  { key: "Regular", label: "Regular (322)" },
];
const selectCls = "w-full appearance-none rounded-xl bg-surface px-4 py-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-ink/15";

function Select({ label, value, onChange, children, className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <select aria-label={label} value={value} onChange={onChange} className={selectCls}>{children}</select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden />
    </div>
  );
}

export default function TransactionsView() {
  const seed = useTransaksi();
  const total = 842 + seed.filter((t) => t.items).length; // angka 842 = total desain; ditambah nota baru
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [rekanan, setRekanan] = useState("Semua");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [picked, setPicked] = useState([]);

  const rekananList = useMemo(() => [...new Set(seed.map((t) => t.nama))], [seed]);
  const shown = useMemo(() => seed.filter((t) =>
    (tab === "Semua" || t.tipe === tab) && (status === "Semua" || t.status === status) &&
    (rekanan === "Semua" || t.nama === rekanan) &&
    (t.id + t.nama + t.sub).toLowerCase().includes(q.toLowerCase())), [seed, q, tab, status, rekanan]);

  const allPicked = shown.length > 0 && shown.every((t) => picked.includes(t.id));
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Pusat transaksi <span className="text-navy-400">• Real-time Hub</span></p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">Manajemen Transaksi</h1>
          <p className="mt-1 max-w-md text-sm text-navy-600">Kelola dan pantau seluruh transaksi laundry, status pencucian, serta penagihan harian.</p>
        </div>
        <div className="flex flex-col gap-3 lg:items-end">
          <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"><Download className="h-4 w-4" aria-hidden /> Ekspor Data <ChevronDown className="h-4 w-4" aria-hidden /></button>
          <div className="flex gap-3">
            <Link href="/transaksi/tambah" className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" aria-hidden /> Tambah Transaksi</Link>
            <Link href="/transaksi/tambah?mode=scan" className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white"><ScanLine className="h-4 w-4" aria-hidden /> Scan Nota AI</Link>
          </div>
        </div>
      </header>

      <section aria-label="Ringkasan status" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, unit, chip, icon: Icon, box }) => (
          <div key={label} className="flex items-center gap-4 rounded-xl bg-white p-4">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-ink ${box}`}><Icon className="h-6 w-6" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">{label}</p>
              <p className="text-3xl font-bold text-ink">{value} <span className="text-base font-medium text-navy-600">{unit}</span></p>
            </div>
            <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-ink">{chip}</span>
          </div>
        ))}
      </section>

      <section className="rounded-xl bg-white">
        <div className="space-y-4 p-4 lg:p-5">
          <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto_auto]">
            <label className="relative block">
              <span className="sr-only">Cari transaksi</span>
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden />
              <input value={q} onChange={reset(setQ)} placeholder="Cari ID Transaksi, Nama Pelanggan, atau Villa..." className="w-full rounded-xl bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/15" />
            </label>
            <button type="button" className="inline-flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3 text-sm lg:w-64"><span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4 text-ink" aria-hidden /> 01 Okt 2024 - 24 Okt 2024</span><ChevronDown className="h-4 w-4 text-navy-400" aria-hidden /></button>
            <Select label="Filter rekanan" value={rekanan} onChange={reset(setRekanan)} className="lg:w-44">
              <option value="Semua">Semua Rekanan</option>
              {rekananList.map((r) => <option key={r}>{r}</option>)}
            </Select>
            <Select label="Filter status" value={status} onChange={reset(setStatus)} className="lg:w-44">
              <option value="Semua">Semua Status</option>
              {statusList.map((s) => <option key={s}>{s}</option>)}
            </Select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" className="inline-flex rounded-xl bg-surface p-1">
              {tabs.map((t) => (
                <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => { setTab(t.key); setPage(1); }} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === t.key ? "bg-ink text-white" : "text-navy-600"}`}>{t.label}</button>
              ))}
            </div>
            <p className="flex items-center gap-4 text-sm text-navy-600">
              <span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-mint" /> 5 Batch Cucian Berjalan</span>
              <span className="inline-flex items-center gap-1.5"><RefreshCw className="h-4 w-4 text-ink" aria-hidden /> Sinkronisasi otomatis</span>
            </p>
          </div>
          {picked.length > 0 && <p role="status" className="rounded-lg bg-mint-soft px-3 py-2 text-sm font-medium text-ink">{picked.length} transaksi dipilih</p>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>
                <th scope="col" className="w-12 px-5 py-3.5"><input type="checkbox" aria-label="Pilih semua" checked={allPicked} onChange={() => setPicked(allPicked ? [] : shown.map((t) => t.id))} className="h-4 w-4 accent-[var(--color-ink)]" /></th>
                {["ID transaksi", "Tanggal & waktu", "Pelanggan / properti", "Tipe", "Rincian layanan", "Total nilai", "Pembayaran", "Status", "Aksi"].map((h) => <th key={h} scope="col" className="px-4 py-3.5 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((t) => {
                const Icon = t.tipe === "Villa" ? Building2 : User;
                return (
                  <tr key={t.id} className="odd:bg-white even:bg-surface/40">
                    <td className="px-5 py-4"><input type="checkbox" aria-label={`Pilih ${t.id}`} checked={picked.includes(t.id)} onChange={() => toggle(t.id)} className="h-4 w-4 accent-[var(--color-ink)]" /></td>
                    <td className="whitespace-nowrap px-4 py-4 font-bold text-ink"><Link href={`/transaksi/${t.id}`} className="hover:underline">#{t.id}</Link></td>
                    <td className="px-4 py-4"><p className="font-medium">{t.tanggal}</p><p className="text-xs text-navy-600">{t.jam}</p></td>
                    <td className="px-4 py-4"><div className="flex items-center gap-3"><span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-ink"><Icon className="h-5 w-5" /></span><div><p className="font-semibold text-ink">{t.nama}</p><p className="text-xs text-navy-600">{t.sub}</p></div></div></td>
                    <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${t.tipe === "Villa" ? "bg-mint-soft text-ink" : "bg-surface text-navy-600"}`}>{t.tipe}</span></td>
                    <td className="px-4 py-4"><p className="font-medium">{t.layanan}</p><p className="text-xs text-navy-600">{t.detail}</p></td>
                    <td className="whitespace-nowrap px-4 py-4 text-right font-bold text-ink">{rupiah(t.total)}</td>
                    <td className="px-4 py-4"><Badge tone={t.bayar.startsWith("Lunas") ? "green" : "amber"}>{t.bayar}</Badge></td>
                    <td className="px-4 py-4"><Badge tone={statusTone[t.status]}>{t.status}</Badge></td>
                    <td className="px-4 py-4"><div className="flex gap-1 text-navy-600">
                      <Link href={`/transaksi/${t.id}`} aria-label={`Lihat ${t.id}`} className="rounded-lg p-2 hover:bg-surface"><Eye className="h-[18px] w-[18px]" /></Link>
                      <button type="button" aria-label={`Cetak ${t.id}`} className="rounded-lg p-2 hover:bg-surface"><Printer className="h-[18px] w-[18px]" /></button>
                    </div></td>
                  </tr>
                );
              })}
              {!shown.length && <tr><td colSpan={10} className="px-5 py-12 text-center text-navy-600">Tidak ada transaksi yang cocok dengan filter.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-sm text-navy-600">
          <p>Menampilkan <b>1-{shown.length}</b> dari <b>{total}</b> transaksi</p>
          <label className="flex items-center gap-2">Tampilkan:
            <select value={perPage} onChange={(e) => { setPerPage(+e.target.value); setPage(1); }} className="rounded-lg bg-white px-3 py-1.5 text-ink">
              {[10, 25, 50].map((n) => <option key={n} value={n}>{n} per halaman</option>)}
            </select>
          </label>
        </div>
        <Pagination page={page} totalPages={Math.ceil(total / perPage)} onChange={setPage} />
      </footer>
    </div>
  );
}
