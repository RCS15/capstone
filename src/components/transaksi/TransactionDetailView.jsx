"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Printer,
  UserRound,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

const card = "rounded-xl bg-white p-5";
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

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className={`${card} flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between`}>
        <div className="min-w-0">
          <Link
            href="/transaksi"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Manajemen Transaksi
          </Link>
          <h1 className="mt-2 break-words text-2xl font-bold text-ink lg:text-3xl">
            Nota {transaction.nomor_nota}
          </h1>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-navy-600">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" aria-hidden />
              Diterima:{" "}
              <b className="text-ink">{formatDate(transaction.tgl_terima)}</b>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" aria-hidden />
              Dikirim:{" "}
              <b className="text-ink">{formatDate(transaction.tgl_kirim)}</b>
            </span>
            <span className="text-xs">
              Dibuat {formatDateTime(transaction.created_at)}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink"
        >
          <Printer className="h-4 w-4" aria-hidden />
          Cetak
        </button>
      </header>

      <section className={card} aria-label="Pelanggan transaksi">
        <h2 className="text-lg font-bold text-ink">Pelanggan</h2>
        {customer ? (
          <div className="mt-4 flex flex-wrap items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-surface text-ink">
              <UserRound className="h-6 w-6" aria-hidden />
            </span>
            <div className="min-w-0">
              <Link
                href={`/pelanggan/${encodeURIComponent(customer.id_pelanggan)}`}
                className="font-semibold text-ink hover:underline"
              >
                {customer.nama_pelanggan}
              </Link>
              <p className="mt-1 flex items-start gap-1.5 text-sm text-navy-600">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {customer.alamat || "Alamat tidak tersedia"}
              </p>
              {customer.no_telepon && (
                <p className="mt-1 text-sm text-navy-600">
                  {customer.no_telepon}
                </p>
              )}
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm text-navy-600">
            Data pelanggan tidak tersedia.
          </p>
        )}
      </section>

      <section className={card} aria-label="Detail barang transaksi">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Detail barang</h2>
            <p className="mt-1 text-sm text-navy-600">
              Rincian barang yang tercatat pada nota.
            </p>
          </div>
          <p className="rounded-lg bg-surface px-3 py-2 text-sm font-semibold text-ink">
            Total item: {formatNumber(transaction.total_item)}
          </p>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[800px] text-sm">
            <thead className="bg-surface">
              <tr>
                {[
                  "Nama barang",
                  "Jumlah reguler",
                  "Jumlah spotting",
                  "Harga normal",
                  "Harga spotting",
                  "Total barang",
                ].map((heading) => (
                  <th key={heading} scope="col" className={headingCell}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {details.map((detail) => {
                const barang = normalizeRelation(detail.barang);
                return (
                  <tr key={detail.id_detail}>
                    <td className="px-4 py-3.5 font-semibold text-ink">
                      {barang?.nama_barang ?? "Barang tidak tersedia"}
                    </td>
                    <td className="px-4 py-3.5">
                      {formatNumber(detail.jumlah_reguler)}
                    </td>
                    <td className="px-4 py-3.5">
                      {formatNumber(detail.jumlah_spotting)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {formatRupiah(detail.harga_normal)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {formatRupiah(detail.harga_spotting)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-ink">
                      {formatRupiah(detail.total_harga_barang)}
                    </td>
                  </tr>
                );
              })}
              {!details.length && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-navy-600">
                    Tidak ada detail barang pada nota ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${card} flex flex-wrap items-center justify-between gap-3`}>
        <p className="text-sm font-semibold text-navy-600">
          Total transaksi
        </p>
        <p className="text-2xl font-bold text-ink">
          {formatRupiah(transaction.total_keseluruhan)}
        </p>
      </section>
    </div>
  );
}
