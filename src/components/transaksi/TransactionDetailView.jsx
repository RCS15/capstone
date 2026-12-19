"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  MapPin,
  Package,
  Phone,
  Printer,
  ReceiptText,
  UserRound,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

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
  const [retry, setRetry] = useState(0);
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

  return (
    <div className="min-h-full space-y-4 bg-[#f0f3ff] p-3 lg:p-5 print:bg-white print:p-0">
      <header className={`${card} p-4 lg:p-5 print:break-inside-avoid`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-600">
              Operasional <span className="text-navy-400">/</span> Manajemen
              Transaksi <span className="text-navy-400">/</span> Detail Nota
            </p>
            <h1 className="mt-2 break-words text-2xl font-bold text-[#123d55] lg:text-3xl">
              Nota Transaksi #{transaction.nomor_nota}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-navy-600">
              <span className="rounded-full bg-[#e8f4f7] px-2.5 py-1 font-semibold text-[#087a83]">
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
              <span>Dibuat {formatDateTime(transaction.created_at)} WITA</span>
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
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f4f7] text-[#087a83]">
            <Building2 className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#123d55]">
              Detail Pelanggan &amp; Alamat
            </h2>
            <p className="text-xs text-navy-600">
              Informasi pelanggan dari data transaksi.
            </p>
          </div>
        </div>
        {customer ? (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex min-w-0 items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#f0f3ff] text-[#123d55]">
                <UserRound className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <Link
                  href={`/pelanggan/${encodeURIComponent(customer.id_pelanggan)}`}
                  className="font-bold text-[#123d55] hover:underline"
                >
                  {customer.nama_pelanggan}
                </Link>
                <p className="mt-1 text-xs text-navy-600">{categoryLabel}</p>
              </div>
            </div>
            <div className="space-y-2 border-t border-line pt-3 text-sm md:border-l md:border-t-0 md:pl-5 md:pt-0">
              <p className="flex items-start gap-2 text-navy-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#087a83]" aria-hidden />
                <span>{customer.alamat || "Alamat tidak tersedia"}</span>
              </p>
              {customer.no_telepon && (
                <a
                  href={`tel:${customer.no_telepon}`}
                  className="flex items-center gap-2 text-sm font-semibold text-[#087a83]"
                >
                  <Phone className="h-4 w-4" aria-hidden />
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

      <section className={`${card} overflow-hidden print:break-inside-avoid`} aria-label="Manifest item transaksi">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 lg:px-5">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f4f7] text-[#087a83]">
              <Package className="h-4 w-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#123d55]">
                Manifest Item &amp; Rincian Harga
              </h2>
              <p className="mt-0.5 text-xs text-navy-600">
                Daftar barang dan tarif yang tercatat pada nota.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[#e8f4f7] px-3 py-1 text-xs font-semibold text-[#087a83]">
            {details.length} jenis barang
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-[#f2f4ff]">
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
                  <th key={heading} scope="col" className={headingCell}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {details.map((detail, index) => {
                const barang = normalizeRelation(detail.barang);
                return (
                  <tr key={detail.id_detail} className="odd:bg-white even:bg-[#fbfcff]">
                    <td className="px-4 py-3 text-xs text-navy-600">
                      {String(index + 1).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#123d55]">
                      {barang?.nama_barang ?? "Barang tidak tersedia"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatNumber(detail.jumlah_reguler)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatNumber(detail.jumlah_spotting)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-navy-600">
                      {formatRupiah(detail.harga_normal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-navy-600">
                      {formatRupiah(detail.harga_spotting)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-bold text-[#123d55]">
                      {formatRupiah(detail.total_harga_barang)}
                    </td>
                  </tr>
                );
              })}
              {!details.length && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-navy-600">
                    Tidak ada detail barang pada nota ini.
                  </td>
                </tr>
              )}
            </tbody>
            {!!details.length && (
              <tfoot className="border-t border-line bg-[#f2f4ff]">
                <tr>
                  <th colSpan={2} className="px-4 py-3 text-left text-xs uppercase text-navy-600">
                    Total nota
                  </th>
                  <td className="px-4 py-3 font-semibold text-[#123d55]">
                    {formatNumber(transaction.total_item)} item
                  </td>
                  <td colSpan={3} />
                  <td className="whitespace-nowrap px-4 py-3 font-bold text-[#123d55]">
                    {formatRupiah(subtotal)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      <section className={`${card} p-4 lg:p-5 print:break-inside-avoid`} aria-label="Ringkasan finansial">
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#e8f4f7] text-[#087a83]">
            <ReceiptText className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#123d55]">Ringkasan Finansial</h2>
            <p className="text-xs text-navy-600">
              Nilai sesuai rincian dan total transaksi dari database.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg bg-[#f2f4ff] p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-navy-600">
              Akumulasi harga barang
            </p>
            <p className="mt-2 text-lg font-bold text-[#123d55]">
              {formatRupiah(subtotal)}
            </p>
          </div>
          <div className="rounded-lg bg-[#083e56] p-4 text-white">
            <p className="text-xs font-semibold uppercase tracking-wide text-white/75">
              Total transaksi
            </p>
            <p className="mt-2 text-xl font-bold">
              {formatRupiah(transaction.total_keseluruhan)}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
