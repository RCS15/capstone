"use client";

import { useState } from "react";
import { UserPlus, Check, Save } from "lucide-react";
import Modal from "@/components/ui/Modal";

const field = "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/15 aria-[invalid=true]:border-danger";
const label = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink";

export default function CustomerFormModal({ customer, onSave, onClose }) {
  const editing = !!customer;
  const [f, setF] = useState({
    nama: customer?.nama ?? "",
    jenis: customer?.jenis ?? "Villa",
    telepon: customer?.telepon ?? "",
    email: customer?.email ?? "",
    alamat: customer ? `${customer.alamat}` : "",
    catatan: customer?.catatan ?? "",
  });
  const [err, setErr] = useState({});
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: undefined }); };

  function submit(e) {
    e.preventDefault();
    const next = {};
    if (!f.nama.trim()) next.nama = "Nama wajib diisi.";
    if (!f.telepon.trim()) next.telepon = "Nomor wajib diisi.";
    setErr(next);
    if (Object.keys(next).length) return;
    onSave({ ...customer, ...f, nama: f.nama.trim() });
  }

  return (
    <Modal
      title={editing ? "Edit Data Pelanggan" : "Tambah Pelanggan Baru"}
      description={editing ? "Perbarui informasi profil mitra villa, kontak PIC, dan ketentuan penagihan." : "Daftarkan mitra villa korporat baru atau pelanggan reguler ke dalam sistem."}
      icon={!editing && <UserPlus className="mb-2 h-5 w-5 text-ink" aria-hidden />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium">Batal</button>
          <button type="submit" form="customer-form" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white">
            {editing ? <Save className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
            {editing ? "Simpan Perubahan" : "Simpan Pelanggan"}
          </button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nama" className={label}>Nama lengkap / properti *</label>
          <input id="nama" value={f.nama} onChange={set("nama")} aria-invalid={!!err.nama} placeholder="Contoh: Villa Ombak Cantik / Bpk. Putu" className={field} />
          {err.nama && <p className="mt-1 text-xs text-danger">{err.nama}</p>}
        </div>
        <div>
          <label htmlFor="jenis" className={label}>Tipe pelanggan *</label>
          <select id="jenis" value={f.jenis} onChange={set("jenis")} className={field}>
            <option value="Villa">Mitra Villa Korporat (B2B)</option>
            <option value="Regular">Pelanggan Reguler</option>
          </select>
        </div>
        <div>
          <label htmlFor="telepon" className={label}>Nomor WhatsApp / telepon *</label>
          <input id="telepon" value={f.telepon} onChange={set("telepon")} aria-invalid={!!err.telepon} placeholder="+62 812-xxxx-xxxx" inputMode="tel" className={field} />
          {err.telepon && <p className="mt-1 text-xs text-danger">{err.telepon}</p>}
        </div>
        <div>
          <label htmlFor="email" className={label}>Email operasional</label>
          <input id="email" type="email" value={f.email} onChange={set("email")} placeholder="nama@properti.com" className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="alamat" className={label}>Alamat pickup &amp; delivery</label>
          <textarea id="alamat" rows={2} value={f.alamat} onChange={set("alamat")} placeholder="Alamat lengkap properti, patokan jalan, atau nomor unit villa..." className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="catatan" className={label}>SOP &amp; catatan khusus pengerjaan</label>
          <textarea id="catatan" rows={2} value={f.catatan} onChange={set("catatan")} placeholder="Catatan khusus dari pelanggan" className={field} />
        </div>
      </form>
    </Modal>
  );
}
