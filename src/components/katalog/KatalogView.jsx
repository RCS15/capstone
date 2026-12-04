"use client";

import { useMemo, useState } from "react";
import { Search, Plus, Pencil, Trash2, ChevronDown, TriangleAlert } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import { useKatalog, setKatalog } from "@/lib/katalogStore";
import { rupiah } from "@/data/pelanggan";

const field = "w-full rounded-lg bg-surface px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ink/15 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger";
const lbl = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink";

function FormModal({ item, daftar, kategori, onSave, onClose }) {
  const [f, setF] = useState({ nama: item?.nama ?? "", kategori: item?.kategori ?? "", tarif: item?.tarif ?? "", aktif: item?.aktif ?? true });
  const [err, setErr] = useState({});
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: undefined }); };

  function submit(e) {
    e.preventDefault();
    const next = {};
    const nama = f.nama.trim();
    if (!nama) next.nama = "Nama layanan wajib diisi.";
    else if (daftar.some((k) => k.id !== item?.id && k.nama.toLowerCase() === nama.toLowerCase())) next.nama = "Nama layanan sudah ada.";
    if (!f.kategori.trim()) next.kategori = "Kategori wajib diisi.";
    if (!(+f.tarif > 0)) next.tarif = "Tarif harus lebih dari 0.";
    setErr(next);
    if (Object.keys(next).length) return;
    onSave({ id: item?.id ?? Date.now(), nama, kategori: f.kategori.trim(), tarif: Math.round(+f.tarif), aktif: f.aktif });
  }

  return (
    <Modal title={item ? "Edit Layanan" : "Tambah Layanan Baru"} description="Tarif dipakai otomatis saat membuat nota transaksi." width="max-w-lg" onClose={onClose}
      footer={<><button type="button" onClick={onClose} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium">Batal</button><button type="submit" form="katalog-form" className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">Simpan Layanan</button></>}>
      <form id="katalog-form" onSubmit={submit} noValidate className="space-y-4">
        <div><label htmlFor="k-nama" className={lbl}>Nama layanan / item *</label><input id="k-nama" value={f.nama} onChange={set("nama")} aria-invalid={!!err.nama} placeholder="Contoh: Sheet Double" className={field} />{err.nama && <p className="mt-1 text-xs text-danger">{err.nama}</p>}</div>
        <div><label htmlFor="k-kat" className={lbl}>Kategori *</label><input id="k-kat" list="daftar-kategori" value={f.kategori} onChange={set("kategori")} aria-invalid={!!err.kategori} placeholder="Contoh: Terry Toweling" className={field} /><datalist id="daftar-kategori">{kategori.map((k) => <option key={k} value={k} />)}</datalist>{err.kategori && <p className="mt-1 text-xs text-danger">{err.kategori}</p>}</div>
        <div><label htmlFor="k-tarif" className={lbl}>Tarif per pcs (Rp) *</label><input id="k-tarif" type="number" min="0" step="500" inputMode="numeric" value={f.tarif} onChange={set("tarif")} aria-invalid={!!err.tarif} className={field} />{err.tarif && <p className="mt-1 text-xs text-danger">{err.tarif}</p>}</div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.aktif} onChange={(e) => setF({ ...f, aktif: e.target.checked })} className="h-4 w-4 accent-[var(--color-ink)]" /> Layanan aktif (muncul di form transaksi)</label>
      </form>
    </Modal>
  );
}

export default function KatalogView() {
  const daftar = useKatalog();
  const [q, setQ] = useState("");
  const [kat, setKat] = useState("Semua");
  const [form, setForm] = useState(null); // null | "new" | item
  const [del, setDel] = useState(null);

  const kategori = useMemo(() => [...new Set(daftar.map((k) => k.kategori))], [daftar]);
  const shown = daftar.filter((k) => (kat === "Semua" || k.kategori === kat) && (k.nama + k.kategori).toLowerCase().includes(q.toLowerCase()));
  const aktif = daftar.filter((k) => k.aktif !== false);
  const rata = aktif.length ? Math.round(aktif.reduce((a, k) => a + k.tarif, 0) / aktif.length) : 0;

  const save = (d) => { setKatalog(daftar.some((k) => k.id === d.id) ? daftar.map((k) => (k.id === d.id ? d : k)) : [d, ...daftar]); setForm(null); };
  const toggle = (k) => setKatalog(daftar.map((x) => (x.id === k.id ? { ...x, aktif: !(x.aktif !== false) } : x)));

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">Master data <span className="text-navy-400">• Tarif standar</span></p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">Katalog Layanan</h1>
          <p className="mt-1 max-w-xl text-sm text-navy-600">Kelola daftar layanan dan tarif per item. Perubahan langsung dipakai pada form Tambah Transaksi.</p>
        </div>
        <button type="button" onClick={() => setForm("new")} className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" aria-hidden /> Tambah Layanan</button>
      </header>

      <section aria-label="Ringkasan" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[["Layanan aktif", `${aktif.length} dari ${daftar.length}`], ["Kategori", `${kategori.length} Kategori`], ["Rata-rata tarif", rupiah(rata)]].map(([k, v]) => <div key={k} className="rounded-xl bg-white p-4"><p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">{k}</p><p className="mt-2 text-2xl font-bold text-ink">{v}</p></div>)}
      </section>

      <section className="rounded-xl bg-white">
        <div className="grid gap-3 p-4 lg:grid-cols-[1fr_16rem] lg:p-5">
          <label className="relative block"><span className="sr-only">Cari layanan</span><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama layanan atau kategori" className="w-full rounded-xl bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/15" /></label>
          <div className="relative"><select aria-label="Filter kategori" value={kat} onChange={(e) => setKat(e.target.value)} className="w-full appearance-none rounded-xl bg-surface px-4 py-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-ink/15"><option value="Semua">Semua Kategori</option>{kategori.map((k) => <option key={k}>{k}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden /></div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600"><tr>{["Layanan / item", "Kategori", "Tarif per pcs", "Status", "Aksi"].map((h) => <th key={h} scope="col" className="px-5 py-3.5 font-semibold">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-line">
              {shown.map((k) => {
                const on = k.aktif !== false;
                return (
                  <tr key={k.id} className="odd:bg-white even:bg-surface/40">
                    <td className="px-5 py-4 font-semibold text-ink">{k.nama}</td>
                    <td className="px-5 py-4 text-navy-600">{k.kategori}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-bold text-ink">{rupiah(k.tarif)}</td>
                    <td className="px-5 py-4"><button type="button" role="switch" aria-checked={on} aria-label={`Status ${k.nama}`} onClick={() => toggle(k)}><Badge tone={on ? "green" : "gray"}>{on ? "Aktif" : "Nonaktif"}</Badge></button></td>
                    <td className="px-5 py-4"><div className="flex gap-1 text-navy-600"><button type="button" aria-label={`Edit ${k.nama}`} onClick={() => setForm(k)} className="rounded-lg p-2 hover:bg-surface"><Pencil className="h-[18px] w-[18px]" /></button><button type="button" aria-label={`Hapus ${k.nama}`} onClick={() => setDel(k)} className="rounded-lg p-2 hover:bg-red-50 hover:text-danger"><Trash2 className="h-[18px] w-[18px]" /></button></div></td>
                  </tr>
                );
              })}
              {!shown.length && <tr><td colSpan={5} className="px-5 py-12 text-center text-navy-600">Tidak ada layanan yang cocok.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {form && <FormModal item={form === "new" ? null : form} daftar={daftar} kategori={kategori} onSave={save} onClose={() => setForm(null)} />}
      {del && (
        <Modal width="max-w-md" title="Hapus Layanan" description={`Hapus “${del.nama}” dari katalog? Nota yang sudah dibuat tidak berubah.`} onClose={() => setDel(null)}
          icon={<span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-red-100 text-danger"><TriangleAlert className="h-6 w-6" aria-hidden /></span>}
          footer={<><button type="button" onClick={() => setDel(null)} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium">Batal</button><button type="button" onClick={() => { setKatalog(daftar.filter((k) => k.id !== del.id)); setDel(null); }} className="rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white">Ya, Hapus</button></>}>
          <p className="text-sm text-navy-600">Tarif saat ini: <b className="text-ink">{rupiah(del.tarif)}</b> per pcs.</p>
        </Modal>
      )}
    </div>
  );
}
