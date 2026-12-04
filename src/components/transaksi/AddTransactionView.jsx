"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { addTransaksi, nextId } from "@/lib/transaksiStore";
import { PencilLine, Sparkles, Camera, ImagePlus, Plus, Trash2, RotateCcw, Printer, CircleCheck, Info, X, Lightbulb } from "lucide-react";
import { mitra, hasilScan } from "@/data/layanan";
import { useKatalog, useKatalogAktif } from "@/lib/katalogStore";
import { rupiah } from "@/data/pelanggan";

const card = "rounded-xl bg-white p-5";
const lbl = "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-navy-600";
const field = "w-full rounded-lg bg-surface px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ink/15";
const prio = [["Reguler", "24 Jam"], ["Kilat", "12 Jam"], ["Express", "6 Jam"]];
let seq = 0;
const toItem = (nama, qty) => ({ id: `item-${++seq}`, nama, qty });
const fieldWhite = field.replace("bg-surface", "bg-white");

export default function AddTransactionView({ initialMode = "manual" }) {
  const semua = useKatalog();
  const katalog = useKatalogAktif(); // hanya layanan aktif untuk pilihan
  const tarifOf = (nama) => semua.find((k) => k.nama === nama) ?? { nama, kategori: "—", tarif: 0 };
  const [mode, setMode] = useState(initialMode);
  const [items, setItems] = useState([]);
  const [mitraNama, setMitraNama] = useState(mitra[0].nama);
  const [tgl, setTgl] = useState("2024-10-24");
  const [prioritas, setPrioritas] = useState("Reguler");
  const [catatan, setCatatan] = useState("");
  const [file, setFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [banner, setBanner] = useState(true);
  const [saved, setSaved] = useState(null); // id nota yang baru disimpan
  const [error, setError] = useState("");
  const input = useRef(null);
  const [pick, setPick] = useState({ nama: katalog[0]?.nama ?? "", qty: 1 });

  function addPicked(e) {
    e.preventDefault();
    const nama = katalog.some((k) => k.nama === pick.nama) ? pick.nama : katalog[0]?.nama;
    if (!nama) return setError("Katalog layanan kosong. Tambahkan layanan di menu Katalog Layanan.");
    const q = Math.max(1, Math.floor(+pick.qty) || 1);
    setItems((l) => {
      const ada = l.find((i) => i.nama === nama);
      return ada ? l.map((i) => (i === ada ? { ...i, qty: i.qty + q } : i)) : [...l, toItem(nama, q)];
    });
    setPick({ ...pick, qty: 1 });
    setSaved(null);
    setError("");
  }

  const m = mitra.find((x) => x.nama === mitraNama);
  const qty = items.reduce((a, i) => a + i.qty, 0);
  const subtotal = items.reduce((a, i) => a + i.qty * tarifOf(i.nama).tarif, 0);
  const diskon = Math.round((subtotal * m.diskon) / 100);
  const ppn = Math.round((subtotal - diskon) * 0.11);
  const total = subtotal - diskon + ppn;

  function onFile(f) {
    if (!f) return;
    setFile(f); setScanning(true); setSaved(null);
    setTimeout(() => { setItems(hasilScan.map(([n, q]) => toItem(n, q))); setScanning(false); setBanner(true); }, 1200); // simulasi OCR
  }
  const patch = (id, p) => setItems((l) => l.map((i) => (i.id === id ? { ...i, ...p } : i)));
  function save() {
    if (!items.length) return setError("Tambahkan minimal 1 item cucian sebelum menyimpan.");
    if (!tgl) return setError("Tanggal masuk wajib diisi.");
    const id = nextId();
    const d = new Date(`${tgl}T00:00`);
    addTransaksi({
      id,
      tanggal: d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
      jam: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }).replace(".", ":") + " WITA",
      nama: m.nama, sub: m.area, tipe: m.diskon > 0 ? "Villa" : "Regular",
      layanan: items.slice(0, 2).map((i) => i.nama).join(", ") + (items.length > 2 ? ` +${items.length - 2}` : ""),
      detail: `${qty} Pcs • ${prioritas}`,
      total, bayar: m.diskon > 0 ? "Tempo 30 Hari" : "Lunas", status: "Dalam Cuci",
      items: items.map((i) => ({ nama: i.nama, qty: i.qty, tarif: tarifOf(i.nama).tarif })),
      subtotal, diskon, ppn, prioritas, catatan,
    });
    setError(""); setSaved(id); setItems([]); setFile(null); setCatatan(""); setPrioritas("Reguler");
  }
  function reset() { setError(""); setItems([]); setFile(null); setCatatan(""); setPrioritas("Reguler"); setSaved(null); }

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs text-navy-600">ID Tiket: {items.length ? "#TRX-20241024-089" : "-"}</p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">Tambah Transaksi Laundry Baru</h1>
          <p className="mt-1 max-w-xl text-sm text-navy-600">Pilih metode input manual atau unggah foto nota fisik untuk ekstraksi otomatis menggunakan AI Scan Nota.</p>
        </div>
        <div role="tablist" aria-label="Metode input" className="inline-flex rounded-2xl bg-white p-1.5 shadow-sm">
          <button role="tab" aria-selected={mode === "manual"} onClick={() => setMode("manual")} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${mode === "manual" ? "bg-ink text-white" : "text-navy-600"}`}><PencilLine className="h-4 w-4" aria-hidden /> Input Manual</button>
          <button role="tab" aria-selected={mode === "scan"} onClick={() => setMode("scan")} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${mode === "scan" ? "bg-ink text-white" : "text-navy-600"}`}><Sparkles className="h-4 w-4" aria-hidden /> Scan Nota AI <span className="rounded bg-mint px-1.5 py-0.5 text-[10px] text-white">98% Akurat</span></button>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          {mode === "scan" && (
            <section className={card} aria-label="Pindai nota">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-ink">{file ? "Ekstraksi Bon Fisik Villa & Mitra" : "Pindai Bon / Nota Fisik"}</h2>
                <span className="rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-ink">OCR Vision Engine v2.4</span>
              </div>
              <input ref={input} type="file" accept="image/jpeg,image/png,image/heic" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
              {file ? (
                <div className="mt-4 rounded-xl bg-surface p-4 text-sm">
                  <p className="font-semibold text-ink">{file.name} <span className="font-normal text-navy-600">· {(file.size / 1048576).toFixed(1)} MB</span></p>
                  {scanning ? <p role="status" className="mt-2 text-navy-600">Menganalisis tulisan tangan dan memetakan item…</p> : <p className="mt-2 flex items-center gap-2 text-ink"><CircleCheck className="h-4 w-4 text-mint" aria-hidden /> {items.length} item terpetakan dengan katalog harga kontrak. Tingkat keyakinan 97,8%.</p>}
                  <div className="mt-3 flex gap-2"><button type="button" onClick={() => input.current.click()} className="rounded-lg bg-white px-3 py-2 font-medium">Unggah File Baru</button></div>
                </div>
              ) : (
                <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }} className="mt-4 rounded-2xl bg-surface px-6 py-10 text-center">
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white text-ink"><Camera className="h-6 w-6" aria-hidden /></span>
                  <p className="mt-4 text-lg font-bold text-ink">Tarik &amp; lepas foto bon fisik di sini, atau klik untuk memilih file</p>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-navy-600">Mendukung format JPG, PNG, atau HEIC (Maksimal 10 MB). AI Vision Engine akan mendeteksi tulisan tangan, menghitung berat, dan memetakan item linen secara otomatis.</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <button type="button" onClick={() => input.current.click()} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white"><ImagePlus className="h-4 w-4" aria-hidden /> Unggah Foto Nota</button>
                    <button type="button" onClick={() => input.current.click()} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-ink">Buka Kamera Langsung</button>
                  </div>
                </div>
              )}
              {banner && items.length > 0 && (
                <div role="note" className="mt-4 flex items-start gap-3 rounded-xl bg-sky-50 p-4 text-sm">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden />
                  <div className="flex-1"><p className="font-semibold text-ink">Periksa Rincian Sebelum Disimpan</p><p className="text-navy-600">Angka jumlah pcs dan harga per item di bawah ini dapat diubah langsung jika terdapat tulisan tangan nota yang kurang jelas.</p></div>
                  <button type="button" aria-label="Tutup" onClick={() => setBanner(false)}><X className="h-4 w-4" /></button>
                </div>
              )}
              {!file && <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface px-4 py-3 text-sm text-navy-600"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden /><span><b className="text-ink">Tips Foto:</b> Pastikan seluruh bon fisik terlihat datar, tulisan terbaca jelas, dan pencahayaan rata untuk tingkat akurasi OCR 98%.</span></p>}
            </section>
          )}

          <section className={card} aria-label="Daftar item">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">{mode === "scan" && items.length ? "Daftar Item Terdeteksi" : "Daftar Item Cucian"} <span className="ml-2 rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-navy-600">{items.length} Item</span></h2>
              {mode === "scan" && <button type="button" onClick={() => { setItems((l) => [...l, toItem(katalog[0]?.nama ?? "", 1)]); setSaved(null); setError(""); }} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white"><Plus className="h-4 w-4" aria-hidden /> Tambah Item Layanan</button>}
            </div>
            {mode === "manual" && (
              <form onSubmit={addPicked} className="mt-4 flex flex-wrap items-end gap-3 rounded-xl bg-surface p-3">
                <div className="min-w-52 flex-1">
                  <label htmlFor="pick-item" className={lbl}>Layanan / item</label>
                  <select id="pick-item" value={pick.nama} onChange={(e) => setPick({ ...pick, nama: e.target.value })} className={fieldWhite}>
                    {katalog.map((k) => <option key={k.nama} value={k.nama}>{k.nama} — Rp {k.tarif.toLocaleString("id-ID")}/pcs</option>)}
                  </select>
                </div>
                <div className="w-28">
                  <label htmlFor="pick-qty" className={lbl}>Jumlah (pcs)</label>
                  <input id="pick-qty" type="number" min={1} value={pick.qty} onChange={(e) => setPick({ ...pick, qty: e.target.value })} className={fieldWhite} />
                </div>
                <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"><Plus className="h-4 w-4" aria-hidden /> Tambah ke Daftar</button>
              </form>
            )}
            {items.length ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600"><tr>{["Nama item / layanan", "Jumlah (pcs)", "Tarif satuan", "Subtotal", "Aksi"].map((h) => <th key={h} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-line">
                    {items.map((i) => (
                      <tr key={i.id}>
                        <td className="px-4 py-3"><select aria-label="Item" value={i.nama} onChange={(e) => patch(i.id, { nama: e.target.value })} className={`${field} max-w-48 font-semibold`}>{katalog.map((k) => <option key={k.nama}>{k.nama}</option>)}</select><p className="mt-1 text-xs text-navy-600">Kategori: {tarifOf(i.nama).kategori}</p></td>
                        <td className="px-4 py-3"><input type="number" min={1} aria-label={`Jumlah ${i.nama}`} value={i.qty} onChange={(e) => patch(i.id, { qty: Math.max(1, +e.target.value || 1) })} className={`${field} w-20 text-center font-semibold`} /></td>
                        <td className="px-4 py-3">{tarifOf(i.nama).tarif.toLocaleString("id-ID")}</td>
                        <td className="whitespace-nowrap px-4 py-3 font-bold text-ink">{rupiah(i.qty * tarifOf(i.nama).tarif)}</td>
                        <td className="px-4 py-3"><button type="button" aria-label={`Hapus ${i.nama}`} onClick={() => setItems((l) => l.filter((x) => x.id !== i.id))} className="rounded-lg p-2 text-navy-600 hover:bg-red-50 hover:text-danger"><Trash2 className="h-[18px] w-[18px]" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 text-center">
                <p className="text-lg font-bold text-ink">Belum ada item layanan yang ditambahkan</p>
                <p className="mx-auto mt-2 max-w-md text-sm text-navy-600">{mode === "scan" ? "Unggah foto nota fisik di atas untuk deteksi otomatis atau klik tombol “Tambah Item” untuk memilih katalog cucian." : "Pilih layanan dan jumlah pada kolom di atas, lalu klik “Tambah ke Daftar”."}</p>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className={card} aria-label="Profil pelanggan">
            <h2 className="text-lg font-bold text-ink">Profil Pelanggan</h2>
            <div className="mt-4 space-y-4">
              <div><label htmlFor="mitra" className={lbl}>Pilih mitra villa / pelanggan</label>
                <select id="mitra" value={mitraNama} onChange={(e) => setMitraNama(e.target.value)} className={field}>{mitra.map((x) => <option key={x.nama}>{x.nama}</option>)}</select>
                {m.diskon > 0 && <p className="mt-2 rounded-lg bg-sky-50 px-3 py-2 text-xs font-medium text-ink">Tarif Khusus Mitra Villa · Diskon {m.diskon}% Kontrak</p>}</div>
              <div><label htmlFor="tgl" className={lbl}>Tanggal masuk</label><input id="tgl" type="date" value={tgl} onChange={(e) => { setTgl(e.target.value); setError(""); }} className={field} /></div>
              <div><span className={lbl}>Prioritas &amp; tingkat layanan</span>
                <div role="radiogroup" className="grid grid-cols-3 gap-2">{prio.map(([n, j]) => <button key={n} type="button" role="radio" aria-checked={prioritas === n} onClick={() => setPrioritas(n)} className={`rounded-lg px-2 py-2 text-center text-sm font-semibold ${prioritas === n ? "bg-ink text-white" : "bg-surface text-ink"}`}>{n}<span className="block text-xs font-normal opacity-80">{j}</span></button>)}</div></div>
              <div><label htmlFor="cat" className={lbl}>Instruksi khusus / catatan noda</label><textarea id="cat" rows={3} value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Contoh: Gunakan aroma softener Frangipani, pisahkan pool towel cokelat, perhatikan noda sunscreen" className={field} /></div>
            </div>
          </section>

          <section className={card} aria-label="Rincian perhitungan">
            <h2 className="text-lg font-bold text-ink">Rincian Perhitungan</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              {[["Total Kuantitas Linen", `${qty} Pcs`], ["Subtotal Transaksi", rupiah(subtotal)], [`Diskon Kontrak Mitra (${m.diskon}%)`, diskon ? `- ${rupiah(diskon)}` : "Rp 0"], ["Pajak PPN (11%)", rupiah(ppn)]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-navy-600">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            <div className="mt-4 rounded-xl bg-ink p-4 text-white"><p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Total pembayaran akhir</p><p className="mt-1 text-3xl font-bold">{rupiah(total)}{!items.length && <span className="ml-2 text-sm font-normal opacity-80">/ Menunggu data</span>}</p></div>
            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-danger">{error}</p>}
            {saved && <p role="status" className="mt-3 rounded-lg bg-mint-soft px-3 py-2 text-sm font-medium text-ink">Nota #{saved} tersimpan. <Link href="/transaksi" className="underline">Lihat di Manajemen Transaksi</Link></p>}
            <button type="button" disabled={!items.length} onClick={save} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"><Printer className="h-4 w-4" aria-hidden /> Simpan Transaksi &amp; Cetak Nota</button>
            <button type="button" onClick={reset} className="mt-3 inline-flex w-full items-center justify-center gap-2 text-sm font-medium text-navy-600 hover:text-ink"><RotateCcw className="h-4 w-4" aria-hidden /> Reset Formulir</button>
          </section>
        </aside>
      </div>
    </div>
  );
}
