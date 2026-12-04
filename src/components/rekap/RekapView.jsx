"use client";

import { useMemo, useState } from "react";
import { Printer, Send, FileDown, RefreshCw, RotateCcw, ChevronDown, CircleCheck, Copy, QrCode, Receipt } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { usePelanggan } from "@/lib/pelangganStore";
import { useTransaksi } from "@/lib/transaksiStore";
import { rupiah } from "@/data/pelanggan";
import { BULAN, BULAN_SINGKAT, rekapContoh } from "@/data/rekap";

const card = "rounded-xl bg-white p-5";
const lbl = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-navy-600";
const sel = "w-full appearance-none rounded-xl bg-surface px-4 py-3 pr-9 text-sm font-medium outline-none focus:ring-2 focus:ring-ink/15";
const DEFAULT = { mitra: "Villa Sunset Serenity", bulan: 9, tahun: 2024, status: "Menunggu Pembayaran" };
const DONUT = ["#0f2747", "#2a7fa6", "#1f7a65", "#d97706"];
const kg = (n) => n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const PER = 6;

function Pilih({ id, label, value, onChange, children }) {
  return (
    <div className="relative">
      <label htmlFor={id} className={lbl}>{label}</label>
      <select id={id} value={value} onChange={onChange} className={sel}>{children}</select>
      <ChevronDown className="pointer-events-none absolute right-3 top-[2.6rem] h-4 w-4 text-navy-400" aria-hidden />
    </div>
  );
}

export default function RekapView() {
  const pelanggan = usePelanggan();
  const txs = useTransaksi();
  const [draft, setDraft] = useState(DEFAULT);
  const [p, setP] = useState(DEFAULT); // parameter yang sudah dihitung
  const [page, setPage] = useState(1);
  const [salin, setSalin] = useState("");
  const villas = pelanggan.filter((c) => c.jenis === "Villa");
  const mitra = pelanggan.find((c) => c.nama === p.mitra);
  const set = (k) => (e) => setDraft({ ...draft, [k]: k === "mitra" || k === "status" ? e.target.value : +e.target.value });

  const r = useMemo(() => {
    const contoh = rekapContoh.mitra === p.mitra && rekapContoh.bulan === p.bulan && rekapContoh.tahun === p.tahun ? rekapContoh : null;
    const own = txs.filter((t) => {
      const [, m, y] = t.tanggal.split(" ");
      return t.nama === p.mitra && BULAN_SINGKAT.indexOf(m) === p.bulan && +y === p.tahun;
    }).map((t) => ({ id: t.id, po: "—", tanggal: t.tanggal, antar: "—", unit: t.layanan, detail: t.detail, kg: null, sub: t.subtotal ?? Math.round(t.total / 1.11), qc: !["Dalam Cuci", "Setrika & Packing"].includes(t.status) }));
    const base = contoh?.summary ?? { nota: 0, pcs: 0, kg: 0, subtotal: 0 };
    const rows = [...own, ...(contoh?.rows ?? []).map((x) => ({ ...x, qc: true }))];
    const subtotal = base.subtotal + own.reduce((a, x) => a + x.sub, 0);
    const diskon = Math.round(subtotal * 0.05);
    const ppn = Math.round((subtotal - diskon) * 0.11);
    return { contoh, rows, nota: base.nota + own.length, pcs: base.pcs + own.reduce((a, x) => a + (parseInt(x.detail, 10) || 0), 0), kg: base.kg, subtotal, diskon, ppn, total: subtotal - diskon + ppn };
  }, [txs, p]);

  const pages = Math.max(1, Math.ceil(r.rows.length / PER));
  const shown = r.rows.slice((page - 1) * PER, page * PER);
  const bulan = BULAN[p.bulan];
  const billing = r.contoh?.billingId ?? `VLL-${String(mitra?.id ?? 0).slice(-3).padStart(3, "0")}`;
  const inv = `INV/BPL/${p.tahun}/${String(p.bulan + 1).padStart(2, "0")}/012`;
  const tempo = `10 ${BULAN[(p.bulan + 1) % 12].slice(0, 3)}`;
  const kat = r.contoh?.kategori ?? [];
  const totKg = kat.reduce((a, k) => a + k.kg, 0) || 1;
  const wa = `https://wa.me/?text=${encodeURIComponent(`Rekap tagihan ${p.mitra} periode ${bulan} ${p.tahun}: ${r.nota} nota, total ${rupiah(r.total)}. Invoice ${inv}, jatuh tempo ${tempo}.`)}`;
  const offs = kat.map((_, i) => kat.slice(0, i).reduce((a, k) => a + (k.kg / totKg) * 251.3, 0));

  const stat = [
    ["Total transaksi", `${r.nota} Nota`, r.nota ? "Manifes masuk" : "Belum ada nota"],
    ["Volume linen", `${r.pcs.toLocaleString("id-ID")} Pcs`, `≈ ${kg(r.kg)} Kg Netto`],
    ["Subtotal layanan", rupiah(r.subtotal), "Gross Billing Volume"],
    ["Diskon mitra", `- ${rupiah(r.diskon)}`, "Kontrak Korporat 2024"],
    ["PPN 11%", rupiah(r.ppn), "NPWP Terdaftar"],
  ];

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="max-w-xl text-2xl font-bold text-ink lg:text-3xl">Rekapitulasi Bulanan &amp; Tagihan Mitra Villa</h1>
          <p className="mt-2 max-w-xl text-sm text-navy-600">Rekapitulasi berkala pesanan cucian linen, penghitungan volume per unit/kamar, serta penerbitan invoice resmi B2B (Faktur Pajak &amp; Tagihan Operasional).</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"><Printer className="h-4 w-4" aria-hidden /> Print Rekapitulasi</button>
          <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"><Send className="h-4 w-4" aria-hidden /> Kirim via WA / Email</a>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"><FileDown className="h-4 w-4" aria-hidden /> Export PDF Faktur Resmi</button>
        </div>
      </header>

      <section className={card} aria-label="Parameter rekapitulasi">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-lg font-bold text-ink">Parameter Rekapitulasi &amp; Filter Penagihan</h2><p className="text-sm text-navy-600">Konfigurasi rentang penagihan, validasi manifes fisik, dan rekonsiliasi nilai kontrak</p></div>
          <p className="flex items-center gap-3 text-xs text-navy-600"><span className="rounded-full bg-surface px-3 py-1.5 font-mono">#BPL-REC-{p.tahun}{String(p.bulan + 1).padStart(2, "0")}-09 • Auto-Sync</span>
            <button type="button" onClick={() => { setDraft(DEFAULT); setP(DEFAULT); setPage(1); }} className="inline-flex items-center gap-1 font-medium hover:text-ink"><RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset Filter</button></p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setP(draft); setPage(1); }} className="mt-5 grid gap-4 lg:grid-cols-[2fr_1fr_1fr_1.2fr_auto] lg:items-end">
          <Pilih id="mitra" label="Mitra korporat / villa" value={draft.mitra} onChange={set("mitra")}>{villas.map((v) => <option key={v.id}>{v.nama}</option>)}</Pilih>
          <Pilih id="bulan" label="Periode penagihan" value={draft.bulan} onChange={set("bulan")}>{BULAN.map((b, i) => <option key={b} value={i}>{b}</option>)}</Pilih>
          <Pilih id="tahun" label="Tahun" value={draft.tahun} onChange={set("tahun")}>{[2024, 2025, 2026].map((y) => <option key={y}>{y}</option>)}</Pilih>
          <Pilih id="status" label="Status tagihan" value={draft.status} onChange={set("status")}>{["Menunggu Pembayaran", "Lunas", "Jatuh Tempo"].map((s) => <option key={s}>{s}</option>)}</Pilih>
          <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white"><RefreshCw className="h-4 w-4" aria-hidden /> Hitung Ulang</button>
        </form>
        <p className="mt-4 rounded-lg bg-surface px-4 py-2.5 text-sm text-navy-600">Periode terpilih: <b className="text-ink">1 - {new Date(p.tahun, p.bulan + 1, 0).getDate()} {bulan} {p.tahun}</b> • <b className="text-ink">{r.nota} Nota Terbit</b> • Master Billing ID: {billing} • Status: <b className="text-ink">{p.status}</b></p>
      </section>

      <section aria-label="Ringkasan tagihan" className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {stat.map(([k, v, s]) => <div key={k} className="rounded-xl bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">{k}</p><p className="mt-3 break-words text-xl font-bold text-ink">{v}</p><p className="mt-2 text-xs text-navy-600">{s}</p></div>)}
        <div className="rounded-xl bg-ink p-4 text-white"><p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Total tagihan <span className="ml-1 rounded bg-mint px-1.5 py-0.5 text-[10px]">INV/B2B</span></p><p className="mt-3 break-words text-xl font-bold">{rupiah(r.total)}</p><p className="mt-2 text-xs opacity-80">Tempo: {tempo} (14 Hari)</p></div>
      </section>

      <section className="rounded-xl bg-white" aria-label="Rincian nota">
        <div className="p-5 pb-3"><h2 className="text-lg font-bold text-ink">Rincian Transaksi Harian / Nota Fisik</h2><p className="text-sm text-navy-600">Daftar rekonsiliasi manifes cucian dari {p.mitra}</p></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600"><tr>{["No. faktur / nota", "Jadwal operasional", "Alokasi unit / item", "Berat", "QC sanitasi", "Subtotal", "Status rekap"].map((h) => <th key={h} scope="col" className="px-4 py-3.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {shown.map((x) => (
                <tr key={x.id} className="odd:bg-white even:bg-surface/40">
                  <td className="px-4 py-3.5"><p className="font-bold text-ink">#{x.id}</p><p className="font-mono text-xs text-navy-600">{x.po}</p></td>
                  <td className="px-4 py-3.5"><p className="font-medium">{x.tanggal}</p><p className="text-xs text-navy-600">Antar: {x.antar}</p></td>
                  <td className="px-4 py-3.5"><p className="font-semibold text-ink">{x.unit}</p><p className="text-xs text-navy-600">{x.detail}</p></td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right">{x.kg ? `${kg(x.kg)} Kg` : "—"}</td>
                  <td className="px-4 py-3.5"><Badge tone={x.qc ? "green" : "amber"}>{x.qc ? "Lolos" : "Proses"}</Badge></td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-bold text-ink">{rupiah(x.sub)}</td>
                  <td className="px-4 py-3.5"><Badge tone="blue">Rekap</Badge></td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={7} className="px-5 py-12 text-center text-navy-600">Belum ada nota untuk {p.mitra} pada {bulan} {p.tahun}.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-navy-600">
          <p>Menampilkan {shown.length} dari total {r.nota} nota fisik terlampir pada invoice #{inv}</p>
          <Pagination page={page} totalPages={pages} onChange={setPage} />
        </div>
      </section>

      {kat.length > 0 && (
        <section className={card} aria-label="Kategori linen">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-bold text-ink">Kategori Linen &amp; Distribusi Volume</h2><p className="text-sm text-navy-600">Rincian alokasi gramasi, penanganan spesifik, dan biaya per klaster linen hotel &amp; villa</p></div><Badge tone="gray">{r.pcs.toLocaleString("id-ID")} Pcs Total</Badge></div>
          <div className="mt-5 grid gap-5 lg:grid-cols-[260px_1fr]">
            <div className="rounded-xl bg-surface p-4 text-center">
              <svg viewBox="0 0 100 100" role="img" aria-label="Distribusi volume linen" className="mx-auto h-44 w-44 -rotate-90">
                {kat.map((k, i) => { const len = (k.kg / totKg) * 251.3; return <circle key={k.nama} cx="50" cy="50" r="40" fill="none" stroke={DONUT[i]} strokeWidth="14" strokeDasharray={`${len} ${251.3 - len}`} strokeDashoffset={-offs[i]} />; })}
              </svg>
              <p className="-mt-28 mb-20 text-2xl font-bold text-ink">{kg(totKg)}<span className="block text-xs font-medium text-navy-600">KG NETTO</span></p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {kat.map((k, i) => (
                <div key={k.nama} className="rounded-xl bg-surface p-4 text-sm">
                  <div className="flex items-start justify-between gap-2"><p className="flex items-center gap-2 font-bold text-ink"><span aria-hidden className="h-3 w-3 rounded-full" style={{ background: DONUT[i] }} />{k.nama}</p><p className="font-bold text-ink">{rupiah(k.nilai)}</p></div>
                  <p className="mt-2 flex justify-between text-navy-600"><span>{k.pcs} Pcs ({Math.round((k.pcs / r.contoh.summary.pcs) * 100)}% Volume)</span><span>{kg(k.kg)} Kg Netto</span></p>
                  <p className="mt-1 text-xs text-navy-600">{k.info}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className={card} aria-label="Instruksi pembayaran">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="text-lg font-bold text-ink">Instruksi &amp; Metode Pembayaran</h2><p className="text-sm text-navy-600">Corporate Settlement Hub &amp; Lembar Otorisasi Pengesahan Faktur</p></div>
          <p className="flex gap-2"><Badge tone="blue">Tempo Aktif: Net 14 Hari</Badge><Badge tone="red">Jatuh Tempo: {tempo} {p.bulan === 11 ? p.tahun + 1 : p.tahun}</Badge></p></div>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[["BCA Virtual Account", "8271 9024 1008 9012", `a/n BPL - ${p.mitra}`], ["Mandiri Corporate Escrow", "145-00-98213-9", "a/n PT Bali Puspa Pratama"]].map(([n, no, an]) => (
            <div key={n} className="flex flex-col justify-between rounded-xl bg-surface p-4">
              <p className="text-sm font-semibold text-ink">{n}</p>
              <div className="mt-3 rounded-lg bg-white p-3.5">
                <p className="flex flex-wrap items-center justify-between gap-2 font-mono text-base font-bold text-ink">
                  <span>{no}</span>
                  <button type="button" onClick={() => { navigator.clipboard?.writeText(no.replace(/\s/g, "")); setSalin(n); }} className="inline-flex items-center gap-1 rounded-lg bg-surface px-2.5 py-1.5 font-sans text-xs font-medium text-navy-900 hover:bg-line/50"><Copy className="h-3.5 w-3.5" aria-hidden />{salin === n ? "Tersalin" : "Salin"}</button>
                </p>
                <p className="mt-1 text-xs text-navy-600">{an}</p>
              </div>
            </div>
          ))}
          <div className="flex flex-col justify-between rounded-xl bg-surface p-4 md:col-span-2 xl:col-span-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge tone="green">QRIS B2B</Badge>
                <span className="text-sm font-semibold text-ink">EDC / Delivery</span>
              </div>
              <Badge tone="blue">Card &amp; QR</Badge>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <QrCode className="h-7 w-7 shrink-0 text-ink" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink">EDC Merchant Portable</p>
                  <p className="text-xs text-navy-600">Serah terima fisik linen di lokasi</p>
                </div>
              </div>
              <span className="shrink-0 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink">Driver Ready</span>
            </div>
            <p className="mt-2.5 flex items-center gap-1.5 text-xs text-navy-600">
              <Receipt className="h-3.5 w-3.5 shrink-0" aria-hidden /> Struk fisik EDC langsung tercetak di lokasi
            </p>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-sky-50 p-4 text-sm text-navy-600"><CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden /><span>Berita Acara / Invoice: <b className="font-mono text-ink">{inv}</b>. Batas pembayaran {tempo} {p.bulan === 11 ? p.tahun + 1 : p.tahun}, 17:00 WITA. Pembayaran yang diterima akan langsung memperbarui status manifes pada modul audit keuangan.</span></p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white"><Send className="h-4 w-4" aria-hidden /> Kirim Bukti via WhatsApp</a>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-surface px-5 py-3 text-sm font-medium text-ink"><Printer className="h-4 w-4" aria-hidden /> Cetak Rekap</button>
        </div>
      </section>
    </div>
  );
}
