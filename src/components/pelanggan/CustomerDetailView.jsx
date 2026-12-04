"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Pencil, Trash2, Plus, Phone, Mail, MapPin, UserRound, CreditCard, NotebookText } from "lucide-react";
import Badge from "@/components/ui/Badge";
import CustomerFormModal from "./CustomerFormModal";
import DeleteCustomerModal from "./DeleteCustomerModal";
import { usePelanggan, setPelanggan } from "@/lib/pelangganStore";
import { useTransaksi, useHydrated } from "@/lib/transaksiStore";
import { statusTone } from "@/data/transaksi";
import { rupiah } from "@/data/pelanggan";

const card = "rounded-xl bg-white p-5";
const lbl = "text-[11px] font-semibold uppercase tracking-wider text-navy-600";
const initials = (n) => n.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function Info({ icon: Icon, label, children }) {
  return (
    <div>
      <p className={`${lbl} flex items-center gap-1.5`}><Icon className="h-3.5 w-3.5" aria-hidden /> {label}</p>
      <div className="mt-1.5 text-sm font-medium text-ink">{children || <span className="text-navy-400">—</span>}</div>
    </div>
  );
}

export default function CustomerDetailView({ id }) {
  const router = useRouter();
  const rows = usePelanggan();
  const txs = useTransaksi();
  const hydrated = useHydrated();
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const c = rows.find((r) => String(r.id) === id);

  if (!hydrated) return <div role="status" className="p-8 text-sm text-navy-600">Memuat data pelanggan…</div>;
  if (!c)
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-ink">Pelanggan tidak ditemukan</h1>
        <Link href="/pelanggan" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink underline"><ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke Daftar Pelanggan</Link>
      </div>
    );

  const villa = c.jenis === "Villa";
  const riwayat = txs.filter((t) => t.nama === c.nama);
  const rata = c.transaksi ? Math.round(c.pengeluaran / c.transaksi) : 0;
  const stats = [["Total transaksi", `${c.transaksi} Nota`], ["Total pengeluaran", rupiah(c.pengeluaran)], ["Rata-rata per nota", rupiah(rata)], ["Nota tercatat di sistem", `${riwayat.length} Nota`]];

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link href="/pelanggan" className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden /> Kembali ke Daftar Pelanggan</Link>
          <h1 className="mt-2 break-words text-2xl font-bold text-ink lg:text-3xl">Detail Pelanggan — {c.nama}</h1>
          <div className="mt-2"><Badge tone={villa ? "green" : "blue"}>{villa ? "Mitra Villa Korporat (B2B)" : "Pelanggan Reguler"}</Badge></div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setEdit(true)} className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"><Pencil className="h-4 w-4" aria-hidden /> Edit Data Pelanggan</button>
          <button type="button" onClick={() => setDel(true)} className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-danger"><Trash2 className="h-4 w-4" aria-hidden /> Hapus</button>
          <Link href="/transaksi/tambah" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" aria-hidden /> Buat Transaksi Baru</Link>
        </div>
      </header>

      <section className={card} aria-label="Profil pelanggan">
        <div className="flex flex-col gap-6 lg:flex-row">
          <span aria-hidden className={`grid h-24 w-24 shrink-0 place-items-center rounded-2xl text-3xl font-bold ${villa ? "bg-ink text-white" : "bg-sky-100 text-ink"}`}>{initials(c.nama)}</span>
          <div className="grid flex-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Info icon={UserRound} label="Nama properti / pelanggan">{c.nama}</Info>
            <Info icon={UserRound} label="PIC operasional">{c.pic.replace("PIC: ", "")}</Info>
            <Info icon={Phone} label="Kontak WhatsApp">{c.telepon}</Info>
            <Info icon={Mail} label="Email">{c.email}</Info>
            <Info icon={MapPin} label="Alamat pickup & delivery">{c.alamatLengkap || `${c.alamat}, ${c.area}`}</Info>
            <Info icon={CreditCard} label="Skema pembayaran">{villa ? "Tempo Bulanan (Villa Invoicing 30 Hari)" : "Bayar Langsung"}</Info>
          </div>
        </div>
        <div className="mt-5 rounded-xl bg-surface p-4">
          <p className={`${lbl} flex items-center gap-1.5`}><NotebookText className="h-3.5 w-3.5" aria-hidden /> SOP &amp; catatan khusus pengerjaan</p>
          <p className="mt-1.5 text-sm text-navy-600">{c.catatan || "Belum ada catatan khusus."}</p>
        </div>
      </section>

      <section aria-label="Statistik" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(([k, v]) => <div key={k} className="rounded-xl bg-white p-4"><p className={lbl}>{k}</p><p className="mt-2 text-xl font-bold text-ink">{v}</p></div>)}
      </section>

      <section className={card} aria-label="Riwayat transaksi">
        <h2 className="text-lg font-bold text-ink">Riwayat Transaksi</h2>
        {riwayat.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600"><tr>{["No. nota", "Tanggal", "Layanan", "Total", "Status"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {riwayat.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-3.5 font-bold text-ink"><Link href={`/transaksi/${t.id}`} className="hover:underline">#{t.id}</Link></td>
                    <td className="px-4 py-3.5">{t.tanggal}, {t.jam}</td>
                    <td className="px-4 py-3.5">{t.layanan}<span className="block text-xs text-navy-600">{t.detail}</span></td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold">{rupiah(t.total)}</td>
                    <td className="px-4 py-3.5"><Badge tone={statusTone[t.status]}>{t.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-navy-600">Belum ada nota untuk pelanggan ini. Klik “Buat Transaksi Baru” untuk memulai.</p>
        )}
      </section>

      {edit && <CustomerFormModal customer={c} onClose={() => setEdit(false)} onSave={(d) => { setPelanggan(rows.map((r) => (r.id === d.id ? d : r))); setEdit(false); }} />}
      {del && <DeleteCustomerModal customer={c} onClose={() => setDel(false)} onConfirm={() => { setPelanggan(rows.filter((r) => r.id !== c.id)); router.push("/pelanggan"); }} />}
    </div>
  );
}
