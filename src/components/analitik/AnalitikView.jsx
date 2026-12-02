"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Sparkles, Bot, TriangleAlert, Clock, Eye, Pencil, Zap, ScanLine, Info, Lightbulb, SlidersHorizontal, CircleCheck, ChevronDown, ListChecks } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { quartiles, isOutlier } from "@/lib/iqr";
import { temuan } from "@/data/analitik";
import { rupiah } from "@/data/pelanggan";

const card = "rounded-xl bg-white p-6";
const btnLight = "inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink";
const btnDark = "inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60";
const fmt = (f, v) => (f.jenis === "harga" ? rupiah(Math.round(v)) : `${v.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Kg`);

const analisa = (f) => {
  const q = quartiles(f.peers);
  const dev = f.nilai > q.high ? ((f.nilai - q.q3) / q.q3) * 100 : ((f.nilai - q.q1) / q.q1) * 100;
  return { q, outlier: isOutlier(f.nilai, q), dev, ekstrem: Math.abs(dev) > 1000 };
};

function Temuan({ f, selesai, onFix }) {
  const [buka, setBuka] = useState(false);
  const [edit, setEdit] = useState(false);
  const [nilai, setNilai] = useState("");
  const a = analisa(f);
  const teks = f.jenis === "harga"
    ? <>Terindikasi salah ketik nominal: <b className="text-danger">1 Sprei King tercatat {rupiah(f.nilai)}</b>. Rentang wajar IQR: <b className="font-mono text-brand-600">{fmt(f, a.q.q1)} - {fmt(f, a.q.q3)}</b>.</>
    : <>Anomali rasio berat: <b className="text-brand-600">42 Pcs Handuk Pool hanya {fmt(f, f.nilai)}</b>. Estimasi wajar IQR: <b className="font-mono text-brand-600">{fmt(f, a.q.q1)} - {fmt(f, a.q.q3)}</b>.</>;

  return (
    <li className="rounded-xl border border-line bg-white p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p><span className="rounded bg-surface px-2 py-0.5 font-mono text-xs font-bold text-ink">#{f.id}</span> <b className="ml-1 text-ink">{f.mitra}</b></p>
        {selesai ? <Badge tone="green">Terkoreksi</Badge> : <span className={`rounded-full px-3 py-1 text-xs font-semibold ${a.ekstrem ? "bg-red-50 text-danger" : "bg-sky-100 text-sky-800"}`}>Outlier {a.ekstrem ? "Ekstrem" : "Berat"} ({a.dev > 0 ? "+" : ""}{Math.round(a.dev).toLocaleString("id-ID")}%)</span>}
      </div>
      <p className="mt-2 text-navy-600">{teks}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <p className="flex items-center gap-1.5 font-mono text-xs text-navy-600"><Clock className="h-4 w-4" aria-hidden /> {f.sumber}</p>
        <div className="flex gap-2">
          <button type="button" aria-expanded={buka} onClick={() => setBuka(!buka)} className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 font-medium text-ink"><Eye className="h-4 w-4" aria-hidden /> Lihat Nota</button>
          {!selesai && <button type="button" onClick={() => { setEdit(!edit); setNilai(String(a.q.q1 + (a.q.q3 - a.q.q1) / 2)); }} className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 font-semibold text-white"><Pencil className="h-4 w-4" aria-hidden /> Edit Nota</button>}
        </div>
      </div>
      {buka && (
        <dl className="mt-3 grid grid-cols-2 gap-2 rounded-lg bg-surface p-3 text-xs sm:grid-cols-5">
          {[["Q1", fmt(f, a.q.q1)], ["Q3", fmt(f, a.q.q3)], ["IQR", fmt(f, a.q.iqr)], ["Batas bawah", fmt(f, a.q.low)], ["Batas atas", fmt(f, a.q.high)]].map(([k, v]) => <div key={k}><dt className="text-navy-600">{k}</dt><dd className="font-mono font-semibold text-ink">{v}</dd></div>)}
          <div className="col-span-full text-navy-600">Pembanding ({f.peers.length} nota): {f.peers.map((p) => fmt(f, p)).join(", ")}</div>
        </dl>
      )}
      {edit && !selesai && (
        <form onSubmit={(e) => { e.preventDefault(); if (+nilai > 0) { onFix(); setEdit(false); } }} className="mt-3 flex flex-wrap items-end gap-3 rounded-lg bg-surface p-3">
          <div><label htmlFor={`k-${f.id}`} className="mb-1 block text-xs font-semibold text-navy-600">Nilai koreksi ({f.jenis === "harga" ? "Rp" : "Kg"})</label><input id={`k-${f.id}`} type="number" min="0" step="any" value={nilai} onChange={(e) => setNilai(e.target.value)} className="w-40 rounded-lg bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ink/15" /></div>
          <button type="submit" className={btnDark}>Simpan Koreksi</button>
          <button type="button" onClick={() => setEdit(false)} className={btnLight}>Batal</button>
        </form>
      )}
    </li>
  );
}

export default function AnalitikView() {
  const [fixed, setFixed] = useState([]);
  const [segar, setSegar] = useState(false);
  const [loading, setLoading] = useState(false);
  const [kalibrasi, setKalibrasi] = useState(false);
  const pending = temuan.filter((f) => !fixed.includes(f.id) && analisa(f).outlier);

  function refresh() { setLoading(true); setTimeout(() => { setLoading(false); setSegar(true); }, 1200); }
  function csv() {
    const baris = ["id,mitra,jenis,nilai,status", ...temuan.map((f) => `${f.id},"${f.mitra}",${f.jenis},${f.nilai},${fixed.includes(f.id) ? "terkoreksi" : "perlu koreksi"}`)];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([baris.join("\n")], { type: "text/csv" }));
    a.download = "anomali-transaksi.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs text-navy-600">Operasional / Pusat Kontrol Laundry / <b className="text-ink">Analisis Data &amp; Intelijen Bisnis</b></p>
          <h1 className="mt-1 text-2xl font-bold text-ink lg:text-3xl">Business Analytics &amp; AI Insights</h1>
          <p className="mt-1 max-w-xl text-sm text-navy-600">Pantau performa finansial, volume cucian linen, retensi mitra villa, dan rekomendasi operasional berbasis AI.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="relative"><select aria-label="Periode" className={`${btnLight} appearance-none pr-9`}><option>Kuartal 4 (Okt - Des 2024)</option><option>Kuartal 3 (Jul - Sep 2024)</option></select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden /></div>
          <button type="button" onClick={() => window.print()} className={btnLight}><Download className="h-4 w-4" aria-hidden /> Ekspor Laporan</button>
          <button type="button" onClick={refresh} disabled={loading} className={btnDark}><Sparkles className="h-4 w-4" aria-hidden /> {loading ? "Menganalisis…" : "Refresh Analisis AI"}</button>
        </div>
      </header>

      <section className={`${card} border-l-4 border-ink`} aria-label="AI insights">
        <div className="flex items-start gap-4 border-b border-line pb-5">
          <span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-white"><Bot className="h-6 w-6" /></span>
          <div><h2 className="text-xl font-bold text-ink">AI Insights &amp; Audit Otomatis (Sinergi DS &amp; OCR Engine)</h2><p className="mt-1 text-sm text-navy-600">Pemantauan real-time integritas data transaksi, deteksi anomali statistik Interquartile Range (IQR), dan kalibrasi otomatis hasil scan OCR nota fisik.</p></div>
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
          <div className="rounded-xl bg-surface p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex gap-3"><TriangleAlert className="mt-1 h-6 w-6 shrink-0 text-danger" aria-hidden /><div><h3 className="font-bold text-ink">Peringatan Anomali Tarif (Metode IQR)</h3><p className="text-sm text-navy-600">Deteksi outlier matematis di luar batas wajar (Q1 - 1.5*IQR / Q3 + 1.5*IQR)</p></div></div>
              <span role="status" className={`rounded-full px-3 py-1.5 text-xs font-semibold ${pending.length ? "bg-red-50 text-danger" : "bg-mint-soft text-ink"}`}>{pending.length ? `${pending.length} Nota Perlu Koreksi` : "Semua Nota Bersih"}</span>
            </div>
            <ul className="mt-4 space-y-3">{temuan.map((f) => <Temuan key={f.id} f={f} selesai={fixed.includes(f.id)} onFix={() => setFixed((x) => [...x, f.id])} />)}</ul>
            <p className="mt-5 flex items-center gap-2 text-sm text-navy-600"><Zap className="h-4 w-4 text-mint" aria-hidden /> Terdeteksi {segar ? "baru saja" : "18 menit yang lalu"} oleh Engine Analitik</p>
            <Link href="/transaksi" className={`${btnDark} mt-3`}><ListChecks className="h-4 w-4" aria-hidden /> Tinjau Semua Transaksi Outlier</Link>
          </div>

          <div className="rounded-xl bg-surface p-5">
            <div className="flex items-start justify-between gap-3"><div className="flex gap-3"><ScanLine className="mt-1 h-6 w-6 shrink-0 text-ink" aria-hidden /><div><h3 className="font-bold text-ink">Evaluasi Input Nota Fisik &amp; Akurasi OCR Engine</h3><p className="text-sm text-navy-600">Pemeriksaan ketepatan pengenalan karakter tulisan tangan</p></div></div><Badge tone="blue">Akurasi 96.2%</Badge></div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-white p-3"><p className="text-xs text-navy-600">Rata-rata Kecepatan OCR</p><p><b className="text-lg text-ink">1.8 Detik</b> / nota</p></div>
              <div className="rounded-lg bg-white p-3"><p className="text-xs text-navy-600">Total Scan Minggu Ini</p><p><b className="text-lg text-ink">142</b> Nota Fisik</p></div>
            </div>
            <p className="mt-3 flex gap-2 rounded-lg bg-white p-3 text-sm text-navy-600"><Info className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden /><span>Terdapat <b className="text-ink">5 nota pelanggan</b> yang membutuhkan koreksi tarif manual karena singkatan tulisan tangan kurang terbaca pada nota fisik.</span></p>
            <div className="mt-3 rounded-lg bg-sky-100/60 p-3 text-sm"><p className="flex items-center gap-2 font-bold text-ink"><Lightbulb className="h-4 w-4" aria-hidden /> Rekomendasi AI Tindakan</p><p className="mt-1 text-navy-600">Gunakan form template standar BPL atau aktifkan kalibrasi pola singkatan lokal untuk meminimalisir salah input.</p></div>
            <p className="mt-4 flex items-center gap-2 text-sm text-navy-600"><CircleCheck className="h-4 w-4 text-mint" aria-hidden /> Status Modul OCR Online{kalibrasi && <b className="text-ink"> • Kalibrasi aktif</b>}</p>
            <button type="button" aria-pressed={kalibrasi} onClick={() => setKalibrasi(!kalibrasi)} className={`${btnLight} mt-3 !bg-white`}><SlidersHorizontal className="h-4 w-4" aria-hidden /> {kalibrasi ? "Matikan Kalibrasi" : "Kalibrasi Pola Singkatan"}</button>
          </div>
        </div>
      </section>

      <section className={`${card} border-l-4 border-mint`} aria-label="Tutup buku">
        <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex gap-4"><span aria-hidden className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-700 text-white"><ListChecks className="h-6 w-6" /></span>
            <div><h2 className="flex flex-wrap items-center gap-2 text-xl font-bold text-ink">Rekap Kesiapan Tagihan Akhir Bulan (Tutup Buku Otomatis) <Badge tone="blue">Status Kesiapan: 100%</Badge></h2><p className="mt-1 text-sm text-navy-600">Seluruh transaksi bulan November untuk 8 mitra hotel/villa sudah terverifikasi tanpa data outlier. Total tagihan siap direkap sebesar <b className="text-ink">Rp 18.450.000</b>.</p></div></div>
          <div className="flex flex-wrap gap-3"><button type="button" onClick={csv} className={btnLight}><Download className="h-4 w-4" aria-hidden /> Ekspor CSV / Excel</button><Link href="/rekapitulasi" className={btnDark}><Sparkles className="h-4 w-4" aria-hidden /> Proses Rekapitulasi Otomatis</Link></div>
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[["Verifikasi Mitra", "8/8 Mitra", "100% Terverifikasi"], ["Outlier Tertunda", "0 Pending", "Bebas Anomali Nota"], ["Total Tagihan Siap Rekap", "Rp 18.450.000", "Periode November 2024"], ["SLA & Penerbitan", "Siap Terbit", "Tepat Waktu (H-3 Bulan)"]].map(([k, v, s]) => <div key={k} className="rounded-xl bg-surface p-4"><dt className="text-sm text-navy-600">{k}</dt><dd className="mt-1 text-xl font-bold text-ink">{v}</dd><dd className="text-sm font-medium text-brand-600">{s}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}
