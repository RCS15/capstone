import { TriangleAlert, CircleAlert, Trash2, User, MapPin } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { rupiah } from "@/data/pelanggan";

export default function DeleteCustomerModal({ customer, onConfirm, onClose }) {
  return (
    <Modal
      width="max-w-lg"
      title="Hapus Data Pelanggan"
      description="Apakah Anda yakin ingin menghapus data pelanggan ini? Tindakan ini tidak dapat dibatalkan dan semua riwayat relasi terkait akan diarsipkan."
      icon={<span className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-red-100 text-danger"><TriangleAlert className="h-6 w-6" aria-hidden /></span>}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium">Batal</button>
          <button type="button" onClick={onConfirm} className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white"><Trash2 className="h-4 w-4" aria-hidden /> Ya, Hapus Pelanggan</button>
        </>
      }
    >
      <div className="rounded-xl bg-surface p-4 text-sm">
        <p className="font-semibold text-ink">{customer.nama}</p>
        <p className="mt-1 flex items-center gap-2 text-navy-600"><User className="h-4 w-4" aria-hidden /> {customer.telepon}</p>
        <p className="mt-1 flex items-center gap-2 text-navy-600"><MapPin className="h-4 w-4" aria-hidden /> {customer.alamat}, {customer.area}</p>
        <p className="mt-3 flex justify-between border-t border-line pt-3"><span className="text-navy-600">Total Transaksi</span><b>{customer.transaksi} Transaksi ({rupiah(customer.pengeluaran)})</b></p>
      </div>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm font-medium text-danger">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> Peringatan: Menghapus data villa ini akan menonaktifkan kontrak aktif dan pembuatan nota baru.
      </p>
    </Modal>
  );
}
