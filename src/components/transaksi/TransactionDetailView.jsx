"use client";

import Link from "next/link";
import { ChevronRight, ChevronDown, Printer, FileDown, Building2, User, CalendarClock, Tag, UserRound, ArrowLeft } from "lucide-react";
import Badge from "@/components/ui/Badge";
import { statusList, statusTone } from "@/data/transaksi";
import { useTransaksi, useHydrated, updateTransaksi } from "@/lib/transaksiStore";
import { rupiah } from "@/data/pelanggan";

const card = "rounded-xl bg-white p-5";
const th = "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-navy-600";

export default function TransactionDetailView({ id }) {
  const list = useTransaksi();
  const hydrated = useHydrated();
  const tx = list.find((t) => t.id === id);

  if (!hydrated) return <div className="p-8 text-sm text-navy-600" role="status">Memuat nota…</div>;
  if (!tx)
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-ink">Nota tidak ditemukan</h1>
        <p className="mt-2 text-sm text-navy-600">Nota #{id} tidak ada atau sudah dihapus.</p>
        <Link href="/transaksi" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink underline"><ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke Manajemen Transaksi</Link>
      </div>
    );

  // Data contoh lama belum punya rincian item; tampilkan ringkasannya saja.
  const qtyAll = tx.items ? tx.items.reduce((a, i) => a + i.qty, 0) : parseInt(tx.detail, 10) || 0;
  const subtotal = tx.subtotal ?? Math.round(tx.total / 1.11);
  const diskon = tx.diskon ?? 0;
  const ppn = tx.ppn ?? tx.total - subtotal;
  const rows = tx.items
    ? tx.items.map((i) => ({ nama: i.nama, qty: i.qty, tarif: i.tarif, sub: i.qty * i.tarif }))
    : [{ nama: tx.layanan, qty: qtyAll, tarif: null, sub: subtotal }];
  const Icon = tx.tipe === "Villa" ? Building2 : User;
  const tag = `#BP-BAG-${id.replace(/\D/g, "")}`;
  const log = [...(tx.riwayat ?? []), { waktu: `${tx.tanggal}, ${tx.jam}`, teks: "Nota dibuat oleh Ni Putu Ayu" }];

  function ubahStatus(s) {
    if (s === tx.status) return;
    const waktu = new Date().toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(/\./g, ":");
    updateTransaksi(id, { status: s, riwayat: [{ waktu, teks: `Status diubah menjadi “${s}”` }, ...(tx.riwayat ?? [])] });
  }

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className={`${card} flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between`}>
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs font-semibold uppercase tracking-wide text-navy-600">
            <Link href="/transaksi" className="hover:text-ink">Manajemen Transaksi</Link><ChevronRight className="h-3 w-3" aria-hidden /><span className="text-brand-600">{id}</span>
          </nav>
          <h1 className="mt-2 break-words text-2xl font-bold text-ink lg:text-3xl">Nota Transaksi #{id}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={statusTone[tx.status]}>{tx.status}</Badge>
            <Badge tone="blue">{tx.tipe === "Villa" ? "Mitra Villa B2B" : "Pelanggan Reguler"}</Badge>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-navy-600">
            <span className="inline-flex items-center gap-1.5"><CalendarClock className="h-4 w-4" aria-hidden /> Dibuat: <b className="text-ink">{tx.tanggal}, {tx.jam}</b></span>
            <span className="inline-flex items-center gap-1.5"><Tag className="h-4 w-4" aria-hidden /> Tag Bag: <b className="text-ink">{tag}</b></span>
            <span className="inline-flex items-center gap-1.5"><UserRound className="h-4 w-4" aria-hidden /> Operator: <b className="text-ink">Ni Putu Ayu</b></span>
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 lg:w-64">
          <div className="relative">
            <select aria-label="Perbarui status" value={tx.status} onChange={(e) => ubahStatus(e.target.value)} className="w-full appearance-none rounded-xl bg-ink px-4 py-3 pr-10 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-mint">
              {statusList.map((s) => <option key={s} value={s}>Status: {s}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white" aria-hidden />
          </div>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink"><Printer className="h-4 w-4" aria-hidden /> Cetak Struk (80mm)</button>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink"><FileDown className="h-4 w-4" aria-hidden /> Unduh PDF</button>
        </div>
      </header>

      <section className={card} aria-label="Detail klien">
        <h2 className="text-lg font-bold text-ink">Detail Klien &amp; Alamat Drop-off</h2>
        <div className="mt-4 flex items-center gap-4">
          <span aria-hidden className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-surface text-ink"><Icon className="h-7 w-7" /></span>
          <div>
            <p className="text-xl font-bold text-ink">{tx.nama}</p>
            <p className="text-sm text-navy-600">{tx.sub}</p>
          </div>
          <div className="ml-auto flex flex-wrap justify-end gap-2"><Badge tone={tx.bayar.startsWith("Lunas") ? "green" : "amber"}>{tx.bayar}</Badge></div>
        </div>
      </section>

      <section className={card} aria-label="Manifest item">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink">Manifest Item &amp; Spesifikasi Linen <span className="ml-2 rounded bg-surface px-2 py-0.5 text-xs font-medium text-navy-600">{rows.length} Kategori</span></h2>
          <p className="text-sm text-navy-600">Akumulasi {qtyAll} Pcs{tx.prioritas ? ` • Prioritas ${tx.prioritas}` : ""}</p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-surface"><tr><th scope="col" className={th}>No</th><th scope="col" className={th}>Item &amp; standar pengerjaan</th><th scope="col" className={`${th} text-right`}>Qty</th><th scope="col" className={`${th} text-right`}>Tarif satuan</th><th scope="col" className={`${th} text-right`}>Subtotal</th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((r, i) => (
                <tr key={`${r.nama}-${i}`}>
                  <td className="px-4 py-3.5 text-navy-400">{String(i + 1).padStart(2, "0")}</td>
                  <td className="px-4 py-3.5 font-semibold text-ink">{r.nama}</td>
                  <td className="px-4 py-3.5 text-right font-semibold">{r.qty} pcs</td>
                  <td className="px-4 py-3.5 text-right text-navy-600">{r.tarif ? rupiah(r.tarif) : "-"}</td>
                  <td className="px-4 py-3.5 text-right font-bold text-ink">{rupiah(r.sub)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-surface"><tr><td className="px-4 py-3.5 text-xs font-semibold text-navy-600">TOTAL</td><td className="px-4 py-3.5 font-bold text-ink">Akumulasi Muatan Manifest</td><td className="px-4 py-3.5 text-right font-bold">{qtyAll} Pcs</td><td /><td className="px-4 py-3.5 text-right font-bold text-ink">{rupiah(subtotal)}</td></tr></tfoot>
          </table>
        </div>
      </section>

      <section className={card} aria-label="Ringkasan finansial">
        <h2 className="text-lg font-bold text-ink">Ringkasan Finansial</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl bg-surface p-4"><dt className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">Subtotal layanan</dt><dd className="mt-3 text-xl font-bold text-ink">{rupiah(subtotal)}</dd></div>
          <div className="rounded-xl bg-surface p-4"><dt className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">Diskon mitra</dt><dd className="mt-3 text-xl font-bold text-ink">{diskon ? `- ${rupiah(diskon)}` : "Rp 0"}</dd></div>
          <div className="rounded-xl bg-surface p-4"><dt className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">PPN 11%</dt><dd className="mt-3 text-xl font-bold text-ink">{rupiah(ppn)}</dd></div>
          <div className="rounded-xl bg-ink p-4 text-white"><dt className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Total tagihan</dt><dd className="mt-3 text-2xl font-bold">{rupiah(tx.total)}</dd></div>
        </dl>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className={card} aria-label="Catatan">
          <h2 className="text-lg font-bold text-ink">Catatan Pemeriksaan &amp; SOP Villa</h2>
          <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-navy-600">{tx.catatan || "Belum ada catatan khusus untuk nota ini."}</p>
        </section>
        <section className={card} aria-label="Audit trail">
          <h2 className="text-lg font-bold text-ink">Audit Trail &amp; Aktivitas</h2>
          <ol className="mt-4 space-y-4 border-l border-line pl-4">
            {log.map((l, i) => (
              <li key={i} className="relative text-sm">
                <span aria-hidden className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${i === 0 ? "bg-mint" : "bg-navy-400"}`} />
                <p className="font-semibold text-ink">{l.teks}</p>
                <p className="text-xs text-navy-600">{l.waktu}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
