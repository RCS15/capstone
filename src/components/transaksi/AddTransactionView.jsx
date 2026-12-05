"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { apiRequest, apiRequestAll } from "@/lib/api";

const card = "rounded-xl bg-white p-5";
const label =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-navy-600";
const field =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/15";

function baliToday() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Makassar",
  }).format(new Date());
}

function formatRupiah(value) {
  return `Rp ${(Number(value) || 0).toLocaleString("id-ID")}`;
}

function getCategoryLabel(category) {
  return category === "villa" ? "Villa" : "Spa";
}

export default function AddTransactionView() {
  const router = useRouter();
  const [retry, setRetry] = useState(0);
  const [options, setOptions] = useState({
    status: "loading",
    customers: [],
    goods: [],
    error: "",
  });
  const [customerId, setCustomerId] = useState("");
  const [receiveDate, setReceiveDate] = useState(baliToday);
  const [deliveryDate, setDeliveryDate] = useState(baliToday);
  const [selectedBarang, setSelectedBarang] = useState("");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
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
          setOptions({
            status: "success",
            customers,
            goods,
            error: "",
          });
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
  }, [retry]);

  const availableGoods = useMemo(
    () => options.goods.filter((barang) => !items.some((item) => item.id_barang === barang.id_barang)),
    [items, options.goods]
  );
  const itemCount = items.reduce(
    (total, item) => total + item.jumlah_reguler + item.jumlah_spotting,
    0
  );
  const estimatedTotal = items.reduce(
    (total, item) =>
      total +
      item.jumlah_reguler * Number(item.harga_normal) +
      item.jumlah_spotting * Number(item.harga_spotting),
    0
  );

  function addItem() {
    const barang = availableGoods.find(
      (item) => item.id_barang === selectedBarang
    );
    if (!barang) {
      setError("Pilih barang yang belum ada di daftar.");
      return;
    }

    setItems((current) => [
      ...current,
      {
        id_barang: barang.id_barang,
        nama_barang: barang.nama_barang,
        harga_normal: Number(barang.harga_normal),
        harga_spotting: Number(barang.harga_spotting),
        jumlah_reguler: 1,
        jumlah_spotting: 0,
      },
    ]);
    setSelectedBarang("");
    setError("");
    setSuccess("");
  }

  function changeQuantity(idBarang, fieldName, value) {
    const quantity = value === "" ? 0 : Number(value);
    if (!Number.isSafeInteger(quantity) || quantity < 0) return;

    setItems((current) =>
      current.map((item) =>
        item.id_barang === idBarang
          ? { ...item, [fieldName]: quantity }
          : item
      )
    );
    setError("");
    setSuccess("");
  }

  async function saveTransaction(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!customerId) {
      setError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (!receiveDate || !deliveryDate || deliveryDate < receiveDate) {
      setError("Tanggal kirim tidak boleh sebelum tanggal terima.");
      return;
    }
    if (!items.length) {
      setError("Tambahkan minimal satu barang.");
      return;
    }
    if (
      items.some(
        (item) => item.jumlah_reguler + item.jumlah_spotting <= 0
      )
    ) {
      setError("Jumlah reguler atau spotting setiap barang harus lebih dari nol.");
      return;
    }

    setSaving(true);
    try {
      const result = await apiRequest("/api/transaksi", {
        method: "POST",
        body: {
          id_pelanggan: customerId,
          tgl_terima: receiveDate,
          tgl_kirim: deliveryDate,
          detail: items.map((item) => ({
            id_barang: item.id_barang,
            jumlah_reguler: item.jumlah_reguler,
            jumlah_spotting: item.jumlah_spotting,
          })),
        },
      });
      setSuccess(result.message || "Transaksi berhasil dibuat.");
      setItems([]);
      setCustomerId("");
      setSelectedBarang("");
      router.refresh();
    } catch (saveError) {
      setError(saveError.message || "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  if (options.status === "loading") {
    return (
      <div className="p-8 text-sm text-navy-600" role="status">
        Memuat daftar pelanggan dan barang...
      </div>
    );
  }

  if (options.status === "error") {
    return (
      <div className="m-4 rounded-xl bg-white p-5" role="alert">
        <h1 className="text-xl font-bold text-ink">
          Data transaksi tidak dapat dimuat
        </h1>
        <p className="mt-2 text-sm text-danger">{options.error}</p>
        <button
          type="button"
          onClick={() => {
            setOptions({
              status: "loading",
              customers: [],
              goods: [],
              error: "",
            });
            setRetry((value) => value + 1);
          }}
          className="mt-3 text-sm font-semibold text-ink underline"
        >
          Muat ulang halaman
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={saveTransaction} className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/transaksi"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Kembali ke transaksi
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">
            Tambah Transaksi
          </h1>
          <p className="mt-1 text-sm text-navy-600">
            Buat nota dengan memilih pelanggan dan barang dari database.
          </p>
        </div>
      </header>

      <section className={card} aria-label="Informasi transaksi">
        <h2 className="text-lg font-bold text-ink">Informasi transaksi</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div>
            <label htmlFor="pelanggan" className={label}>
              Pelanggan *
            </label>
            <select
              id="pelanggan"
              required
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value);
                setError("");
              }}
              className={field}
            >
              <option value="">Pilih pelanggan</option>
              {options.customers.map((customer) => (
                <option
                  key={customer.id_pelanggan}
                  value={customer.id_pelanggan}
                >
                  {customer.nama_pelanggan} — {getCategoryLabel(customer.kategori)}
                </option>
              ))}
            </select>
            {!options.customers.length && (
              <p className="mt-2 text-xs text-navy-600">
                Belum ada pelanggan.{" "}
                <Link href="/pelanggan" className="font-semibold underline">
                  Tambahkan pelanggan
                </Link>
              </p>
            )}
          </div>
          <div>
            <label htmlFor="tgl-terima" className={label}>
              Tanggal terima *
            </label>
            <input
              id="tgl-terima"
              required
              type="date"
              value={receiveDate}
              max={deliveryDate || undefined}
              onChange={(event) => {
                setReceiveDate(event.target.value);
                setError("");
              }}
              className={field}
            />
          </div>
          <div>
            <label htmlFor="tgl-kirim" className={label}>
              Tanggal kirim *
            </label>
            <input
              id="tgl-kirim"
              required
              type="date"
              value={deliveryDate}
              min={receiveDate || undefined}
              onChange={(event) => {
                setDeliveryDate(event.target.value);
                setError("");
              }}
              className={field}
            />
          </div>
        </div>
      </section>

      <section className={card} aria-label="Detail barang transaksi">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Detail barang</h2>
            <p className="mt-1 text-sm text-navy-600">
              Jumlah dan tarif mengikuti daftar barang aktif.
            </p>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <select
              aria-label="Pilih barang"
              value={selectedBarang}
              onChange={(event) => setSelectedBarang(event.target.value)}
              className={`${field} min-w-0 flex-1 sm:w-64`}
            >
              <option value="">Pilih barang</option>
              {availableGoods.map((barang) => (
                <option key={barang.id_barang} value={barang.id_barang}>
                  {barang.nama_barang}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addItem}
              disabled={!availableGoods.length}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-ink px-3 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Tambah
            </button>
          </div>
        </div>

        {!options.goods.length && (
          <p className="mt-4 rounded-lg bg-surface p-3 text-sm text-navy-600">
            Belum ada barang aktif.{" "}
            <Link href="/katalog" className="font-semibold underline">
              Buka katalog barang
            </Link>
          </p>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>
                {[
                  "Nama barang",
                  "Jumlah reguler",
                  "Jumlah spotting",
                  "Harga reguler",
                  "Harga spotting",
                  "Subtotal",
                  "Aksi",
                ].map((heading) => (
                  <th key={heading} scope="col" className="px-3 py-3 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => (
                <tr key={item.id_barang}>
                  <td className="px-3 py-3 font-semibold text-ink">
                    {item.nama_barang}
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Jumlah reguler ${item.nama_barang}`}
                      value={item.jumlah_reguler}
                      onChange={(event) =>
                        changeQuantity(
                          item.id_barang,
                          "jumlah_reguler",
                          event.target.value
                        )
                      }
                      className={`${field} w-24 text-center`}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      aria-label={`Jumlah spotting ${item.nama_barang}`}
                      value={item.jumlah_spotting}
                      onChange={(event) =>
                        changeQuantity(
                          item.id_barang,
                          "jumlah_spotting",
                          event.target.value
                        )
                      }
                      className={`${field} w-24 text-center`}
                    />
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {formatRupiah(item.harga_normal)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    {formatRupiah(item.harga_spotting)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-semibold text-ink">
                    {formatRupiah(
                      item.jumlah_reguler * item.harga_normal +
                        item.jumlah_spotting * item.harga_spotting
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      aria-label={`Hapus ${item.nama_barang}`}
                      onClick={() => {
                        setItems((current) =>
                          current.filter(
                            (currentItem) =>
                              currentItem.id_barang !== item.id_barang
                          )
                        );
                        setSuccess("");
                      }}
                      className="rounded-lg p-2 text-navy-600 hover:bg-red-50 hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-navy-600">
                    Belum ada barang di detail transaksi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-navy-600">
            Total item: <b className="text-ink">{itemCount}</b>
          </p>
          <p className="text-sm text-navy-600">
            Perkiraan total:{" "}
            <b className="text-lg text-ink">{formatRupiah(estimatedTotal)}</b>
          </p>
        </div>
      </section>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="rounded-lg bg-mint-soft px-4 py-3 text-sm font-medium text-ink">
          {success}{" "}
          <Link href="/transaksi" className="underline">
            Lihat daftar transaksi
          </Link>
        </p>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={
            saving ||
            !customerId ||
            !items.length ||
            !options.customers.length ||
            !options.goods.length
          }
          className="inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Menyimpan transaksi..." : "Simpan transaksi"}
        </button>
      </div>
    </form>
  );
}
