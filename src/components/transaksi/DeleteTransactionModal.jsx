"use client";

import { useState } from "react";
import { Trash2, TriangleAlert } from "lucide-react";
import Modal from "@/components/ui/Modal";

export default function DeleteTransactionModal({
  transaction,
  onConfirm,
  onClose,
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function confirmDelete() {
    setDeleting(true);
    setError("");
    try {
      await onConfirm();
    } catch (deleteError) {
      setError(deleteError.message || "Gagal menghapus nota.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal
      title="Hapus Nota Transaksi"
      description="Tindakan ini menghapus nota beserta seluruh rincian barangnya."
      onClose={() => {
        if (!deleting) onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            {deleting ? "Menghapus..." : "Ya, Hapus Nota"}
          </button>
        </>
      }
    >
      <div className="rounded-xl bg-surface p-4 text-sm">
        <p className="font-semibold text-ink">
          Nota #{transaction.nomor_nota}
        </p>
        <p className="mt-1 text-navy-600">
          {transaction.total_item} item · Rp{" "}
          {Number(transaction.total_keseluruhan || 0).toLocaleString("id-ID")}
        </p>
      </div>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Nota yang sudah masuk tagihan bulanan tidak dapat dihapus.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}
