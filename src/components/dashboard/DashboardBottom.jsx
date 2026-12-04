"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, TrendingUp, Eye, Printer, CircleCheck, Building2 } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { useTransaksi } from "@/lib/transaksiStore";
import { statusTone } from "@/data/transaksi";
import { rupiah } from "@/data/pelanggan";
import { tren, kategori, topMitra } from "@/data/dashboardBottom";

const card = "rounded-xl bg-white p-5";
const W = 900, X0 = 20, PLOT_W = 810, BASE = 250, PLOT_H = 220;
const AXIS = { rp: { max: 120, ticks: [0, 30, 60, 90, 120], fmt: (v) => (v ? `Rp ${v}M` : "0") }, kg: { max: 4000, ticks: [0, 1000, 2000, 3000, 4000], fmt: (v) => (v ? `${v / 1000}K Kg` : "0") } };

function TrendChart() {
  const [tab, setTab] = useState("rp");
  const ax = AXIS[tab];
  const step = PLOT_W / tren.length;
  const px = (i) => X0 + (i + 0.5) * step;
  const py = (v) => BASE - (v / ax.max) * PLOT_H;
  const pts = tren.map((t, i) => [px(i), py(t.rp)]);
  const line = pts.map(([x, y], i) => (i ? `C ${(pts[i - 1][0] + x) / 2} ${pts[i - 1][1]}, ${(pts[i - 1][0] + x) / 2} ${y}, ${x} ${y}` : `M ${x} ${y}`)).join(" ");
  const area = `${line} L ${pts.at(-1)[0]} ${BASE} L ${pts[0][0]} ${BASE} Z`;
  const volMax = tab === "kg" ? 4000 : 4400; // di tab Pendapatan, batang hanya latar

  return (
    <section className={card} aria-label="Tren performa">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-bold text-ink">Tren Performa &amp; Volume Linen</h2><p className="text-sm text-navy-600">Analisis pendapatan operasional dan volume cuci (Mei - Oktober 2024)</p></div>
        <div role="tablist" className="inline-flex rounded-xl bg-surface p-1">
          {[["rp", "Pendapatan (Rp)"], ["kg", "Volume (Kg / Pcs)"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === k ? "bg-white text-ink shadow-sm" : "text-navy-600"}`}>{l}</button>)}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} 300`} role="img" aria-label={`Grafik ${tab === "rp" ? "pendapatan" : "volume"} Mei sampai Oktober 2024, puncak pada Agustus`} className="mt-4 w-full">
        <defs><linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1f7a65" stopOpacity="0.3" /><stop offset="1" stopColor="#1f7a65" stopOpacity="0.02" /></linearGradient></defs>
        {ax.ticks.map((v) => <g key={v}><line x1={X0} x2={X0 + PLOT_W} y1={py(v)} y2={py(v)} stroke="var(--color-line)" /><text x={W - 8} y={py(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-navy-400)">{ax.fmt(v)}</text></g>)}
        {tren.map((t, i) => { const h = (t.kg / volMax) * PLOT_H; return <rect key={t.bulan} x={px(i) - 22} y={BASE - h} width="44" height={h} rx="4" fill={tab === "kg" ? "#0f2747" : "#94a3b8"} opacity={tab === "kg" ? (t.puncak ? 1 : 0.75) : 0.28} />; })}
        {tab === "rp" && <><path d={area} fill="url(#areaGrad)" /><path d={line} fill="none" stroke="#1f7a65" strokeWidth="3" />{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#fff" stroke="#0f2747" strokeWidth="3"><title>{`${tren[i].bulan}: Rp ${tren[i].rp} juta`}</title></circle>)}</>}
        {tab === "kg" && tren.map((t, i) => <text key={i} x={px(i)} y={py(t.kg / 4000 * ax.max) - 8} textAnchor="middle" fontSize="12" fontWeight="600" fill="#0f2747">{t.kg.toLocaleString("id-ID")}</text>)}
        {tren.map((t, i) => <text key={t.bulan} x={px(i)} y="280" textAnchor="middle" fontSize="12" fontWeight={t.puncak ? 700 : 400} fill={t.puncak ? "#0f2747" : "var(--color-navy-600)"}>{t.bulan}</text>)}
      </svg>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-4 py-2.5 text-xs text-navy-600">
        <span className="flex items-center gap-4"><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-500" /> Revenue Transaksi</span><span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-navy-400" /> Volume Kg Masuk</span></span>
        <span className="flex items-center gap-1.5"><CircleCheck className="h-4 w-4 text-brand-500" aria-hidden /> Integrasi POS &amp; Timbangan Digital Terverifikasi</span>
      </div>
    </section>
  );
}

function Kategori() {
  return (
    <section className={card} aria-label="Kategori layanan">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="flex items-center gap-2 text-lg font-bold text-ink">Kategori Layanan Terbanyak / Terlaris <Badge tone="blue">Top 4 Kategori</Badge></h2><p className="text-sm text-navy-600">Peringkat kategori linen dan layanan berdasarkan volume item diproses serta estimasi kontribusi pendapatan</p></div>
        <span className="rounded-lg bg-surface px-3 py-2 text-xs text-navy-600">Total Volume: <b className="text-ink">12.450 Pcs</b></span>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kategori.map((k, i) => (
          <div key={k.nama} className="rounded-xl bg-surface p-4">
            <div className="flex items-center justify-between gap-2"><p className="flex items-center gap-2 text-sm font-semibold text-navy-900"><span aria-hidden className={`grid h-6 w-6 place-items-center rounded-full text-xs text-white ${i === 1 ? "bg-brand-500" : "bg-navy-900"}`}>{i + 1}</span>{k.nama}</p><b className="text-navy-900">{k.persen}%</b></div>
            <div role="progressbar" aria-valuenow={k.persen} aria-valuemin={0} aria-valuemax={100} aria-label={`Kontribusi ${k.nama}`} className="mt-3 h-1.5 overflow-hidden rounded-full bg-white"><div className={`h-full rounded-full ${i === 1 ? "bg-brand-500" : "bg-navy-900"}`} style={{ width: `${k.persen}%` }} /></div>
            <p className="mt-3 flex justify-between gap-2 text-xs text-navy-600"><span>{k.pcs}</span><b className="whitespace-nowrap text-navy-900">{k.nilai}</b></p>
          </div>
        ))}
      </div>
    </section>
  );
}

function TopMitra() {
  const max = Math.max(...topMitra.map((m) => m.tagihan));
  return (
    <section className={card} aria-label="Top 5 mitra villa">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="flex items-center gap-2 text-lg font-bold text-ink">Top 5 Mitra Villa Teratas <Badge tone="blue">B2B Priority</Badge></h2><p className="text-sm text-navy-600">Mitra properti B2B dengan kontribusi volume linen &amp; perputaran tertinggi bulan ini</p></div>
        <Link href="/pelanggan" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline">Lihat Semua Mitra <ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </div>
      <ol className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {topMitra.map((m, i) => (
          <li key={m.nama} className={`rounded-xl p-4 text-sm ${i === 0 ? "bg-brand-50" : "bg-surface"}`}>
            <div className="flex items-center justify-between gap-2"><span aria-hidden className="grid h-9 w-9 place-items-center rounded-lg bg-white text-navy-900"><Building2 className="h-5 w-5" /></span><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${i === 0 ? "bg-navy-900 text-white" : "bg-white text-navy-600"}`}>{m.peringkat}</span></div>
            <p className="mt-3 font-bold text-navy-900">{m.nama}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-navy-600"><MapPin className="h-3 w-3" aria-hidden /> {m.area}</p>
            <dl className="mt-3 space-y-1 text-xs"><div className="flex justify-between gap-2"><dt className="text-navy-600">Volume</dt><dd className="text-right"><b className="text-navy-900">{m.kg.toLocaleString("id-ID")} Kg</b> ({m.nota} Nota)</dd></div><div className="flex justify-between gap-2"><dt className="text-navy-600">Tagihan</dt><dd className="font-bold text-navy-900">{rupiah(m.tagihan)}</dd></div></dl>
            <div role="progressbar" aria-valuenow={Math.round((m.tagihan / max) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`Porsi tagihan ${m.nama}`} className="mt-3 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-navy-900" style={{ width: `${(m.tagihan / max) * 100}%` }} /></div>
            <p className="mt-2 flex justify-between text-xs"><span className="inline-flex items-center gap-1 font-semibold text-brand-600"><TrendingUp className="h-3 w-3" aria-hidden /> {m.tren}</span><span className="text-navy-400">Bulan ini</span></p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const tabs = [["Semua", () => true], ["Villa", (t) => t.tipe === "Villa"], ["Spa", (t) => t.tipe === "Regular"], ["Selesai", (t) => t.status === "Selesai"], ["Diproses", (t) => ["Dalam Cuci", "Setrika & Packing"].includes(t.status)]];
const PER = 5;

function TabelTerbaru() {
  const all = useTransaksi();
  const [tab, setTab] = useState("Semua");
  const [page, setPage] = useState(1);
  const filter = tabs.find(([k]) => k === tab)[1];
  const rows = all.filter(filter);
  const pages = Math.max(1, Math.ceil(rows.length / PER));
  const shown = rows.slice((page - 1) * PER, page * PER);

  return (
    <section className="rounded-xl bg-white" aria-label="Tabel transaksi terbaru">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-3">
        <div><h2 className="flex items-center gap-2 text-lg font-bold text-ink">Tabel Transaksi Terbaru <Badge tone="green">Real-Time Antrean</Badge></h2><p className="text-sm text-navy-600">Pantau status pencucian, siap kirim, dan tagihan nota operasional</p></div>
        <div role="tablist" className="inline-flex flex-wrap rounded-xl bg-surface p-1">{tabs.map(([k]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setPage(1); }} className={`rounded-lg px-3.5 py-2 text-sm font-medium ${tab === k ? "bg-white text-ink shadow-sm" : "text-navy-600"}`}>{k}</button>)}</div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-sm">
          <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600"><tr>{["ID transaksi", "Tanggal & waktu", "Nama pelanggan", "Jenis", "Total item", "Total harga", "Status", "Aksi"].map((h) => <th key={h} scope="col" className="px-4 py-3.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {shown.map((t) => (
              <tr key={t.id} className="odd:bg-white even:bg-surface/40">
                <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink"><Link href={`/transaksi/${t.id}`} className="hover:underline">#{t.id}</Link></td>
                <td className="px-4 py-3.5">{t.tanggal}, {t.jam}</td>
                <td className="px-4 py-3.5 font-medium text-ink">{t.nama}</td>
                <td className="px-4 py-3.5"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${t.tipe === "Villa" ? "bg-brand-50 text-brand-700" : "bg-surface text-navy-600"}`}>{t.tipe === "Villa" ? "Villa" : "Spa"}</span></td>
                <td className="px-4 py-3.5">{parseInt(t.detail, 10) || 0} Pcs</td>
                <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink">{rupiah(t.total)}</td>
                <td className="px-4 py-3.5"><Badge tone={statusTone[t.status]}>{t.status}</Badge></td>
                <td className="px-4 py-3.5"><div className="flex gap-1 text-navy-600"><Link href={`/transaksi/${t.id}`} aria-label={`Lihat ${t.id}`} className="rounded-lg p-2 hover:bg-surface"><Eye className="h-[18px] w-[18px]" /></Link><Link href={`/transaksi/${t.id}`} aria-label={`Cetak ${t.id}`} className="rounded-lg p-2 hover:bg-surface"><Printer className="h-[18px] w-[18px]" /></Link></div></td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={8} className="px-5 py-12 text-center text-navy-600">Belum ada transaksi pada filter ini.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-navy-600">
        <p>Menampilkan {rows.length ? `${(page - 1) * PER + 1} - ${(page - 1) * PER + shown.length}` : 0} dari <b className="text-ink">{rows.length}</b> transaksi</p>
        <Pagination page={page} totalPages={pages} onChange={setPage} />
      </div>
    </section>
  );
}

export default function DashboardBottom() {
  return (
    <div className="space-y-6">
      <TrendChart />
      <Kategori />
      <TopMitra />
      <TabelTerbaru />
    </div>
  );
}
