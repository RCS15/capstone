"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Pencil,
  MapPin,
  Package,
  Phone,
  Printer,
  ReceiptText,
  Trash2,
  UserRound,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import TransactionEditModal from "./TransactionEditModal";
import DeleteTransactionModal from "./DeleteTransactionModal";

const card =
  "rounded-xl border border-[#e3e9f4] bg-white shadow-[0_2px_8px_rgba(15,39,71,0.04)]";
const headingCell =
  "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-navy-600";

function formatNumber(value) {
  return (Number(value) || 0).toLocaleString("id-ID");
}

function formatRupiah(value) {
  return `Rp ${formatNumber(value)}`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "long",
        timeZone: "Asia/Makassar",
      }).format(date);
}

function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Makassar",
      }).format(date);
}

function normalizeRelation(value) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export default function TransactionDetailView({ id }) {
  const router = useRouter();
  const [retry, setRetry] = useState(0);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [state, setState] = useState({
    status: "loading",
    data: null,
    error: "",
    notFound: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest(`/api/transaksi/${encodeURIComponent(id)}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (active) {
          setState({
            status: "success",
            data: result.data,
            error: "",
            notFound: false,
          });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setState({
            status: "error",
            data: null,
            error: error.message,
            notFound: error.status === 404,
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, retry]);

  if (state.status === "loading") {
    return (
      <div className="p-8 text-sm text-navy-600" role="status">
        Memuat detail transaksi...
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-ink">
          {state.notFound
            ? "Transaksi tidak ditemukan"
            : "Gagal memuat transaksi"}
        </h1>
        <p role="alert" className="mt-2 text-sm text-danger">
          {state.error}
        </p>
        {!state.notFound && (
          <button
            type="button"
            onClick={() => setRetry((value) => value + 1)}
            className="mt-3 text-sm font-semibold text-ink underline"
          >
            Coba lagi
          </button>
        )}
        <Link
          href="/transaksi"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Kembali ke transaksi
        </Link>
      </div>
    );
  }

  const transaction = state.data;
  const customer = normalizeRelation(transaction.pelanggan);
  const details = transaction.detail ?? [];
  const subtotal = details.reduce(
    (total, detail) => total + (Number(detail.total_harga_barang) || 0),
    0
  );
  const categoryLabel =
    customer?.kategori === "villa"
      ? "Villa"
      : customer?.kategori === "spa"
        ? "Spa"
        : "Pelanggan";

  async function saveTransaction(payload) {
    await apiRequest(`/api/transaksi/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
    setEditing(false);
    setRetry((value) => value + 1);
  }

  async function deleteTransaction() {
    await apiRequest(`/api/transaksi/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    router.replace("/transaksi");
    router.refresh();
  }

  return (
    <div className="transaction-note min-h-full space-y-4 bg-[#f0f3ff] p-3 lg:p-5 print:space-y-3 print:bg-white print:p-0">
      <header className={`${card} p-4 lg:p-5 print:break-inside-avoid`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-600 print:hidden">
              Operasional <span className="text-navy-400">/</span> Manajemen
              Transaksi <span className="text-navy-400">/</span> Detail Nota
            </p>
            <p className="hidden text-xs font-bold uppercase tracking-[0.18em] text-navy-600 print:block">
              Bali Puspa Laundry
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#123d55] lg:text-3xl print:mt-1 print:text-xl">
              <span className="block">Nota Transaksi</span>
              <span className="mt-1 block break-words text-lg tracking-wide lg:text-xl print:mt-0 print:text-base">
                #{transaction.nomor_nota}
              </span>
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-navy-600 print:mt-2">
              <span className="rounded-full bg-[#e8f4f7] px-2.5 py-1 font-semibold text-[#087a83] print:border print:border-slate-300 print:bg-white print:px-2 print:py-0.5 print:text-slate-800">
                {categoryLabel}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                Diterima {formatDate(transaction.tgl_terima)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden />
                Dikirim {formatDate(transaction.tgl_kirim)}
              </span>
              <span className="print:hidden">Dibuat {formatDateTime(transaction.created_at)} WITA</span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 print:hidden">
            <Link
              href="/transaksi"
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Kembali
            </Link>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink"
            >
              <Pencil className="h-4 w-4" aria-hidden />
              Edit nota
            </button>
            <button
              type="button"
              onClick={() => setDeleting(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-danger px-3.5 py-2.5 text-sm font-semibold text-white"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Hapus nota
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#083e56] px-3.5 py-2.5 text-sm font-semibold text-white"
            >
              <Printer className="h-4 w-4" aria-hidden />
              Cetak / Simpan PDF
            </button>
          </div>
        </div>
      </header>

      <section className={`${card} p-4 lg:p-5 print:break-inside-avoid`} aria-label="Detail pelanggan dan alamat">
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f4f7] text-[#087a83] print:hidden">
            <Building2 className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#123d55] print:text-sm">
              Detail Pelanggan &amp; Alamat
            </h2>
            <p className="text-xs text-navy-600 print:hidden">
              Informasi pelanggan dari data transaksi.
            </p>
          </div>
        </div>
        {customer ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2 print:mt-2 print:grid-cols-2 print:gap-2">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#f0f3ff] text-[#123d55] print:hidden">
                <UserRound className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <Link
                  href={`/pelanggan/${encodeURIComponent(customer.id_pelanggan)}`}
                  className="font-bold text-[#123d55] hover:underline print:text-black print:no-underline"
                >
                  {customer.nama_pelanggan}
                </Link>
                <p className="mt-1 text-xs text-navy-600 print:hidden">{categoryLabel}</p>
              </div>
            </div>
            <div className="space-y-2 border-t border-line pt-3 text-sm md:border-l md:border-t-0 md:pl-5 md:pt-0 print:space-y-1 print:border-0 print:p-0 print:text-xs">
              <p className="flex items-start gap-2 text-navy-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#087a83] print:hidden" aria-hidden />
                <span>{customer.alamat || "Alamat tidak tersedia"}</span>
              </p>
              {customer.no_telepon && (
                <a
                  href={`tel:${customer.no_telepon}`}
                  className="flex items-center gap-2 text-sm font-semibold text-[#087a83] print:text-black print:no-underline"
                >
                  <Phone className="h-4 w-4 print:hidden" aria-hidden />
                  {customer.no_telepon}
                </a>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-navy-600">
            Data pelanggan tidak tersedia.
          </p>
        )}
      </section>

      <section className={`${card} overflow-hidden print:overflow-visible print:break-inside-auto`} aria-label="Manifest item transaksi">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 lg:px-5 print:gap-1 print:px-2 print:py-2">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f4f7] text-[#087a83] print:hidden">
              <Package className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#123d55] print:text-sm">
                Manifest Item &amp; Rincian Harga
              </h2>
              <p className="mt-0.5 text-xs text-navy-600 print:hidden">
                Daftar barang dan tarif yang tercatat pada nota.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#e8f4f7] px-3 py-1 text-xs font-semibold text-[#087a83] print:px-2 print:py-0.5 print:text-[10px]">
            {details.length} jenis barang
          </span>
        </div>

        <div className="overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[880px] text-left text-sm print:min-w-0 print:table-fixed print:text-[8px]">
            <thead className="bg-[#f2f4ff] print:table-header-group">
              <tr>
                {[
                  "No",
                  "Nama barang",
                  "Jumlah reguler",
                  "Jumlah spotting",
                  "Harga normal",
                  "Harga spotting",
                  "Subtotal",
                ].map((heading) => (
                  <th key={heading} scope="col" className={`${headingCell} print:px-1 print:py-1.5 print:text-[7px]`}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {details.map((detail, index) => {
                const barang = normalizeRelation(detail.barang);
                return (
                  <tr key={detail.id_detail} className="odd:bg-white even:bg-[#fbfcff] print:break-inside-avoid">
                    <td className="px-4 py-3 text-xs text-navy-600 print:px-1 print:py-1.5 print:text-[7px]">
                      {String(index + 1).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#123d55] print:break-words print:px-1 print:py-1.5 print:text-[8px]">
                      {barang?.nama_barang ?? "Barang tidak tersedia"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 print:px-1 print:py-1.5 print:text-[7px]">
                      {formatNumber(detail.jumlah_reguler)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 print:px-1 print:py-1.5 print:text-[7px]">
                      {formatNumber(detail.jumlah_spotting)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-navy-600 print:px-1 print:py-1.5 print:text-[7px]">
                      {formatRupiah(detail.harga_normal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-navy-600 print:px-1 print:py-1.5 print:text-[7px]">
                      {formatRupiah(detail.harga_spotting)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#123d55] print:px-1 print:py-1.5 print:text-[7px]">
                      {formatRupiah(detail.total_harga_barang)}
                    </td>
                  </tr>
                );
              })}
              {!details.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-navy-600 print:py-3">
                    Tidak ada detail barang pada nota ini.
                  </td>
                </tr>
              )}
            </tbody>
            {!!details.length && (
              <tfoot className="border-t border-line bg-[#f2f4ff]">
                <tr>
                  <th colSpan={2} className="px-4 py-3 text-left text-xs uppercase text-navy-600 print:px-1 print:py-1.5 print:text-[7px]">
                    Total nota
                  </th>
                  <td className="px-4 py-3 font-semibold text-[#123d55] print:px-1 print:py-1.5 print:text-[7px]">
                    {formatNumber(transaction.total_item)} item
                  </td>
                  <td colSpan={3} />
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-[#123d55] print:px-1 print:py-1.5 print:text-[7px]">
                    {formatRupiah(subtotal)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      <section className={`${card} p-4 lg:p-5 print:break-inside-avoid print:border-t print:border-slate-300 print:pt-3`}>
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f4f7] text-[#087a83] print:hidden">
            <ReceiptText className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#123d55] print:text-sm">Ringkasan Finansial</h2>
            <p className="text-xs text-navy-600 print:hidden">
              Nilai sesuai rincian dan total transaksi dari database.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 print:mt-2 print:grid-cols-2">
          <div className="rounded-lg bg-[#f2f4ff] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-600">
              Akumulasi harga barang
            </p>
            <p className="mt-2 text-lg font-bold text-[#123d55]">
              {formatRupiah(subtotal)}
            </p>
          </div>
          <div className="rounded-lg bg-[#083e56] p-4 text-white print:bg-white print:text-black print:border print:border-slate-300">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75 print:text-slate-600">
              Total transaksi
            </p>
            <p className="mt-2 text-xl font-bold">
              {formatRupiah(transaction.total_keseluruhan)}
            </p>
          </div>
        </div>
      </section>
      {editing && (
        <TransactionEditModal
          transaction={transaction}
          onSave={saveTransaction}
          onClose={() => setEditing(false)}
        />
      )}
      {deleting && (
        <DeleteTransactionModal
          transaction={transaction}
          onConfirm={deleteTransaction}
          onClose={() => setDeleting(false)}
        />
      )}
    </div>
  );
}
