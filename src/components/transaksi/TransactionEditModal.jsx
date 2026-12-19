"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { apiRequestAll } from "@/lib/api";

const field =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/15";

function normalizeRelation(value) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function formatRupiah(value) {
  return `Rp ${(Number(value) || 0).toLocaleString("id-ID")}`;
}

export default function TransactionEditModal({ transaction, onSave, onClose }) {
  const [options, setOptions] = useState({
    status: "loading",
    customers: [],
    goods: [],
    error: "",
  });
  const [customerId, setCustomerId] = useState(transaction.id_pelanggan);
  const [receiveDate, setReceiveDate] = useState(transaction.tgl_terima);
  const [deliveryDate, setDeliveryDate] = useState(transaction.tgl_kirim ?? "");
  const [selectedGood, setSelectedGood] = useState("");
  const [items, setItems] = useState(() =>
    (transaction.detail ?? []).map((detail) => {
      const good = normalizeRelation(detail.barang);
      return {
        id_barang: detail.id_barang,
        nama_barang: good?.nama_barang ?? "Barang tidak tersedia",
        harga_normal: Number(detail.harga_normal),
        harga_spotting: Number(detail.harga_spotting),
        jumlah_reguler: detail.jumlah_reguler,
        jumlah_spotting: detail.jumlah_spotting,
      };
    })
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      apiRequestAll("/api/pelanggan?limit=100", {
        signal: controller.signal,
      }),
      apiRequestAll("/api/barang?status=active&limit=100", {
        signal: controller.signal,
      }),
    ])
      .then(([customers, goods]) => {
        if (active) {
          setOptions({ status: "success", customers, goods, error: "" });
        }
      })
      .catch((loadError) => {
        if (active && loadError.name !== "AbortError") {
          setOptions({
            status: "error",
            customers: [],
            goods: [],
            error: loadError.message,
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const availableGoods = useMemo(
    () =>
      options.goods.filter(
        (good) => !items.some((item) => item.id_barang === good.id_barang)
      ),
    [items, options.goods]
  );
  const estimatedTotal = items.reduce(
    (total, item) =>
      total +
      item.jumlah_reguler * item.harga_normal +
      item.jumlah_spotting * item.harga_spotting,
    0
  );

  function addItem() {
    const good = availableGoods.find((item) => item.id_barang === selectedGood);
    if (!good) return;

    setItems((current) => [
      ...current,
      {
        id_barang: good.id_barang,
        nama_barang: good.nama_barang,
        harga_normal: Number(good.harga_normal),
        harga_spotting: Number(good.harga_spotting),
        jumlah_reguler: 1,
        jumlah_spotting: 0,
      },
    ]);
    setSelectedGood("");
    setError("");
  }

  function updateQuantity(idBarang, key, value) {
    if (!/^\d*$/.test(value)) return;
    const quantity = value === "" ? 0 : Number(value);
    if (!Number.isSafeInteger(quantity)) return;

    setItems((current) =>
      current.map((item) =>
        item.id_barang === idBarang ? { ...item, [key]: quantity } : item
      )
    );
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!customerId) {
      setError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (!receiveDate || !deliveryDate || deliveryDate < receiveDate) {
      setError("Tanggal transaksi tidak valid.");
      return;
    }
    if (
      !items.length ||
      items.some(
        (item) => item.jumlah_reguler + item.jumlah_spotting <= 0
      )
    ) {
      setError("Tambahkan minimal satu barang dengan jumlah lebih dari nol.");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id_pelanggan: customerId,
        tgl_terima: receiveDate,
        tgl_kirim: deliveryDate,
        detail: items.map(({ id_barang, jumlah_reguler, jumlah_spotting }) => ({
          id_barang,
          jumlah_reguler,
          jumlah_spotting,
        })),
      });
    } catch (saveError) {
      setError(saveError.message || "Gagal menyimpan perubahan nota.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={`Edit Nota ${transaction.nomor_nota}`}
      description="Harga barang yang sudah ada tetap mengikuti harga saat nota dibuat."
      width="max-w-3xl"
      onClose={() => {
        if (!saving) onClose();
      }}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="transaction-edit-form"
            disabled={saving || options.status !== "success"}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Save className="h-4 w-4" aria-hidden />
            {saving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </>
      }
    >
      <form
        id="transaction-edit-form"
        onSubmit={submit}
        className="space-y-5"
        noValidate
      >
        {options.status === "loading" && (
          <p role="status" className="text-sm text-navy-600">
            Memuat pelanggan dan katalog barang...
          </p>
        )}
        {options.status === "error" && (
          <p role="alert" className="text-sm text-danger">
            Gagal memuat pilihan: {options.error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-xs font-semibold text-navy-600">
            Pelanggan
            <select
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className={`${field} mt-1.5`}
              disabled={options.status !== "success"}
            >
              {options.customers.map((customer) => (
                <option
                  key={customer.id_pelanggan}
                  value={customer.id_pelanggan}
                >
                  {customer.nama_pelanggan}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-navy-600">
            Tanggal diterima
            <input
              type="date"
              value={receiveDate}
              onChange={(event) => setReceiveDate(event.target.value)}
              className={`${field} mt-1.5`}
            />
          </label>
          <label className="text-xs font-semibold text-navy-600">
            Tanggal dikirim
            <input
              type="date"
              value={deliveryDate}
              onChange={(event) => setDeliveryDate(event.target.value)}
              className={`${field} mt-1.5`}
            />
          </label>
        </div>

        <section aria-label="Rincian barang nota">
          <h3 className="mb-2 text-sm font-bold text-ink">Rincian barang</h3>
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id_barang}
                className="grid gap-3 rounded-lg border border-line p-3 sm:grid-cols-[minmax(0,1fr)_120px_120px_auto] sm:items-end"
              >
                <div>
                  <p className="font-semibold text-ink">{item.nama_barang}</p>
                  <p className="mt-1 text-xs text-navy-600">
                    Normal {formatRupiah(item.harga_normal)} · Spotting{" "}
                    {formatRupiah(item.harga_spotting)}
                  </p>
                </div>
                <label className="text-xs font-semibold text-navy-600">
                  Jumlah reguler
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={item.jumlah_reguler}
                    onChange={(event) =>
                      updateQuantity(
                        item.id_barang,
                        "jumlah_reguler",
                        event.target.value
                      )
                    }
                    className={`${field} mt-1`}
                  />
                </label>
                <label className="text-xs font-semibold text-navy-600">
                  Jumlah spotting
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={item.jumlah_spotting}
                    onChange={(event) =>
                      updateQuantity(
                        item.id_barang,
                        "jumlah_spotting",
                        event.target.value
                      )
                    }
                    className={`${field} mt-1`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setItems((current) =>
                      current.filter(
                        (candidate) =>
                          candidate.id_barang !== item.id_barang
                      )
                    )
                  }
                  aria-label={`Hapus ${item.nama_barang} dari nota`}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-line px-3 text-danger hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <select
              aria-label="Pilih barang untuk ditambahkan"
              value={selectedGood}
              onChange={(event) => setSelectedGood(event.target.value)}
              className={`${field} min-w-0 flex-1`}
              disabled={options.status !== "success" || !availableGoods.length}
            >
              <option value="">Pilih barang untuk ditambahkan</option>
              {availableGoods.map((good) => (
                <option key={good.id_barang} value={good.id_barang}>
                  {good.nama_barang}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addItem}
              disabled={!selectedGood}
              className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Tambah barang
            </button>
          </div>
        </section>

        <p className="text-right text-sm font-bold text-ink">
          Perkiraan total: {formatRupiah(estimatedTotal)}
        </p>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </form>
    </Modal>
  );
}
