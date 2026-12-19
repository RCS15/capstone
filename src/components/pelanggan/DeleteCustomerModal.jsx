import {
  CircleAlert,
  MapPin,
  Phone,
  Tag,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import Modal from "@/components/ui/Modal";

export default function DeleteCustomerModal({ customer, onConfirm, onClose }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    setConfirming(true);
    setError("");
    try {
      await onConfirm();
    } catch (deleteError) {
      setError(deleteError.message || "Gagal menghapus pelanggan.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <Modal
      width="max-w-lg"
      title="Hapus Data Pelanggan"
      description="Pelanggan hanya dapat dihapus jika tidak memiliki transaksi terkait."
      icon={<span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-red-100 text-danger"><TriangleAlert className="h-6 w-6" aria-hidden /></span>}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={confirming} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-50">Batal</button>
          <button type="button" onClick={confirmDelete} disabled={confirming} className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Trash2 className="h-4 w-4" aria-hidden /> {confirming ? "Menghapus..." : "Ya, Hapus Pelanggan"}</button>
        </>
      }
    >
      <div className="rounded-xl bg-surface p-4 text-sm">
        <p className="font-semibold text-ink">{customer.nama_pelanggan}</p>
        <p className="mt-1 flex items-center gap-2 text-navy-600"><Tag className="h-4 w-4" aria-hidden /> {customer.kategori === "villa" ? "Villa" : "Spa"}</p>
        <p className="mt-1 flex items-center gap-2 text-navy-600"><Phone className="h-4 w-4" aria-hidden /> {customer.no_telepon || "Nomor telepon tidak tersedia"}</p>
        <p className="mt-1 flex items-center gap-2 text-navy-600"><MapPin className="h-4 w-4" aria-hidden /> {customer.alamat || "Alamat tidak tersedia"}</p>
      </div>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm font-medium text-danger">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> Database akan menolak penghapusan jika masih ada transaksi terkait.
      </p>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
    </Modal>
  );
}
