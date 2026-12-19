"use client";

import { useState } from "react";
import { UserPlus, Check, Save } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { validateOptionalPhoneNumber } from "@/validators/pelanggan-validator";

const field = "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/15 aria-[invalid=true]:border-danger";
const label = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink";

export default function CustomerFormModal({ customer, onSave, onClose }) {
  const editing = !!customer;
  const [f, setF] = useState({
    nama_pelanggan: customer?.nama_pelanggan ?? "",
    kategori: customer?.kategori ?? "villa",
    no_telepon: customer?.no_telepon ?? "",
    alamat: customer?.alamat ?? "",
    catatan: customer?.catatan ?? "",
  });
  const [err, setErr] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => {
    setF((current) => ({ ...current, [k]: e.target.value }));
    setErr((current) => ({ ...current, [k]: undefined }));
    setSubmitError("");
  };

  async function submit(e) {
    e.preventDefault();
    const next = {};
    if (!f.nama_pelanggan.trim()) next.nama_pelanggan = "Nama wajib diisi.";
    try {
      validateOptionalPhoneNumber(f.no_telepon);
    } catch (error) {
      next.no_telepon = error.message;
    }
    setErr(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      await onSave({
        nama_pelanggan: f.nama_pelanggan.trim(),
        kategori: f.kategori,
        no_telepon: f.no_telepon.trim() || null,
        alamat: f.alamat.trim() || null,
        catatan: f.catatan.trim() || null,
      });
    } catch (error) {
      setSubmitError(error.message || "Gagal menyimpan data pelanggan.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      title={editing ? "Edit Data Pelanggan" : "Tambah Pelanggan Baru"}
      description={editing ? "Perbarui informasi pelanggan yang tersimpan di database." : "Tambahkan pelanggan kategori Villa atau Spa."}
      icon={!editing && <UserPlus className="mb-2 h-5 w-5 text-ink" aria-hidden />}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={submitting} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-50">Batal</button>
          <button type="submit" form="customer-form" disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {editing ? <Save className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
            {submitting ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Simpan Pelanggan"}
          </button>
        </>
      }
    >
      <form id="customer-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="nama_pelanggan" className={label}>Nama pelanggan *</label>
          <input id="nama_pelanggan" maxLength={150} value={f.nama_pelanggan} onChange={set("nama_pelanggan")} aria-invalid={!!err.nama_pelanggan} placeholder="Nama pelanggan atau properti" className={field} />
          {err.nama_pelanggan && <p className="mt-1 text-xs text-danger">{err.nama_pelanggan}</p>}
        </div>
        <div>
          <label htmlFor="kategori" className={label}>Kategori pelanggan *</label>
          <select id="kategori" value={f.kategori} onChange={set("kategori")} className={field}>
            <option value="villa">Villa</option>
            <option value="spa">Spa</option>
          </select>
        </div>
        <div>
          <label htmlFor="no_telepon" className={label}>Nomor telepon</label>
          <input id="no_telepon" maxLength={20} value={f.no_telepon} onChange={set("no_telepon")} placeholder="Nomor telepon" inputMode="numeric" aria-invalid={!!err.no_telepon} className={field} />
          {err.no_telepon && <p className="mt-1 text-xs text-danger">{err.no_telepon}</p>}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="alamat" className={label}>Alamat</label>
          <textarea id="alamat" maxLength={500} rows={2} value={f.alamat} onChange={set("alamat")} placeholder="Alamat pelanggan" className={field} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="catatan" className={label}>Catatan</label>
          <textarea id="catatan" maxLength={1000} rows={2} value={f.catatan} onChange={set("catatan")} placeholder="Catatan pelanggan" className={field} />
        </div>
        {submitError && <p role="alert" className="text-sm text-danger sm:col-span-2">{submitError}</p>}
      </form>
    </Modal>
  );
}
