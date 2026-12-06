"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Wallet,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import { apiRequest, apiRequestAll } from "@/lib/api";
import {
  getTransactionDateRange,
  sumTransactionTotals,
} from "@/lib/rekap";

const CARD =
  "rounded-xl border border-[#e3e9f4] bg-white shadow-[0_2px_8px_rgba(15,39,71,0.04)]";
const INPUT =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-ink/15";
const MONTHS = Array.from({ length: 12 }, (_, index) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(2024, index, 1))
  )
);
const CATEGORY_LABELS = {
  villa: "Villa",
  spa: "Spa",
  harian: "Harian",
  hotel: "Hotel",
};

function currentPeriod() {
  const now = new Date();
  return {
    bulan: String(now.getMonth() + 1).padStart(2, "0"),
    tahun: String(now.getFullYear()),
  };
}

function resolvePeriod(bulan, tahun) {
  const month = Number(bulan);
  const year = Number(tahun);
  if (
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12 &&
    Number.isInteger(year) &&
    year >= 2000 &&
    year <= 9999
  ) {
    return {
      bulan: String(month).padStart(2, "0"),
      tahun: String(year),
    };
  }
  return currentPeriod();
}

function getPeriodLabel(period) {
  return `${MONTHS[Number(period.bulan) - 1]} ${period.tahun}`;
}

function formatNumber(value) {
  return (Number(value) || 0).toLocaleString("id-ID");
}

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeZone: "UTC",
      }).format(date);
}

function normalizeRelation(value) {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function getCategoryLabel(category) {
  if (!category) return "—";
  return (
    CATEGORY_LABELS[category.toLowerCase()] ??
    `${category.charAt(0).toUpperCase()}${category.slice(1)}`
  );
}

export default function RekapCustomerDetailView({
  id,
  initialMonth,
  initialYear,
}) {
  const router = useRouter();
  const initialPeriod = resolvePeriod(initialMonth, initialYear);
  const [draftPeriod, setDraftPeriod] = useState(initialPeriod);
  const [period, setPeriod] = useState(initialPeriod);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({
    status: "loading",
    data: null,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const { mulai, sampai } = getTransactionDateRange(period);
    const params = new URLSearchParams({
      mulai,
      sampai,
      pelanggan: id,
    });

    async function load() {
      setState({ status: "loading", data: null, error: "" });
      try {
        const [customerResult, transactions] = await Promise.all([
          apiRequest(`/api/pelanggan/${encodeURIComponent(id)}`, {
            signal: controller.signal,
          }),
          apiRequestAll(`/api/rekap?${params}`, {
            limit: 100,
            signal: controller.signal,
          }),
        ]);

        const detailedTransactions = [];
        for (let index = 0; index < transactions.length; index += 5) {
          const batch = transactions.slice(index, index + 5);
          const results = await Promise.all(
            batch.map((transaction) =>
              apiRequest(
                `/api/transaksi/${encodeURIComponent(transaction.nomor_nota)}`,
                { signal: controller.signal }
              )
            )
          );
          detailedTransactions.push(...results.map((result) => result.data));
        }

        if (active) {
          setState({
            status: "success",
            data: {
              customer: customerResult.data,
              transactions: detailedTransactions,
            },
            error: "",
          });
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setState({ status: "error", data: null, error: error.message });
        }
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
  }, [id, period, retry]);

  const customer = state.data?.customer;
  const transactions = state.data?.transactions ?? [];
  const totalTagihan = sumTransactionTotals(transactions);
  const totalItem = transactions.reduce(
    (total, transaction) => total + (Number(transaction.total_item) || 0),
    0
  );
  const categoryLabel = getCategoryLabel(customer?.kategori);
  const periodLabel = getPeriodLabel(period);

  function applyPeriod(event) {
    event.preventDefault();
    const next = resolvePeriod(draftPeriod.bulan, draftPeriod.tahun);
    setDraftPeriod(next);
    setPeriod(next);
    setState({ status: "loading", data: null, error: "" });
    router.replace(
      `/rekapitulasi/${encodeURIComponent(id)}?bulan=${next.bulan}&tahun=${next.tahun}`,
      { scroll: false }
    );
  }

  const backHref = `/rekapitulasi?bulan=${period.bulan}&tahun=${period.tahun}`;

  return (
    <div className="space-y-4 bg-[#f0f3ff] p-3 lg:p-5">
      <header className={`${CARD} p-4 lg:p-5`}>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Kembali ke rekapitulasi
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#087a83]">
              Rekapitulasi / Detail pelanggan
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#123d55] lg:text-3xl">
              {customer?.nama_pelanggan ?? "Detail Rekap Pelanggan"}
            </h1>
          </div>
          {customer && (
            <Badge tone={customer.kategori === "villa" ? "green" : "blue"}>
              {categoryLabel}
            </Badge>
          )}
        </div>
        {customer && (
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-3 text-sm text-navy-600">
            {customer.alamat && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#087a83]" aria-hidden />
                {customer.alamat}
              </span>
            )}
            {customer.no_telepon && (
              <a
                href={`tel:${customer.no_telepon}`}
                className="inline-flex items-center gap-1.5 text-[#087a83]"
              >
                <Phone className="h-4 w-4" aria-hidden />
                {customer.no_telepon}
              </a>
            )}
          </div>
        )}
      </header>

      <section className={`${CARD} p-4 lg:p-5`} aria-label="Filter periode rekap">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-[#087a83]" aria-hidden />
          <h2 className="font-bold text-[#123d55]">Periode tagihan</h2>
        </div>
        <form
          onSubmit={applyPeriod}
          className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <label className="text-xs font-semibold text-navy-600">
            Bulan
            <select
              value={draftPeriod.bulan}
              onChange={(event) =>
                setDraftPeriod((current) => ({
                  ...current,
                  bulan: event.target.value,
                }))
              }
              className={`${INPUT} mt-1.5`}
            >
              {MONTHS.map((month, index) => (
                <option key={month} value={String(index + 1).padStart(2, "0")}>
                  {month}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold text-navy-600">
            Tahun
            <input
              type="number"
              min="2000"
              max="9999"
              required
              value={draftPeriod.tahun}
              onChange={(event) =>
                setDraftPeriod((current) => ({
                  ...current,
                  tahun: event.target.value,
                }))
              }
              className={`${INPUT} mt-1.5`}
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 self-end rounded-lg bg-[#083e56] px-4 py-2.5 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Tampilkan
          </button>
        </form>
      </section>

      {state.status === "error" && (
        <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-danger">
          Gagal memuat detail rekap: {state.error}
          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={() => {
                setState({ status: "loading", data: null, error: "" });
                setRetry((value) => value + 1);
              }}
              className="font-semibold underline"
            >
              Coba lagi
            </button>
            <Link href={backHref} className="font-semibold underline">
              Kembali
            </Link>
          </div>
        </div>
      )}

      <section
        aria-label="Ringkasan tagihan periode"
        className="grid gap-3 sm:grid-cols-3"
      >
        {[
          ["Total tagihan", formatRupiah(totalTagihan), Wallet],
          ["Jumlah transaksi", formatNumber(transactions.length), CalendarDays],
          ["Jumlah item", formatNumber(totalItem), Package],
        ].map(([label, value, Icon]) => (
          <div key={label} className={`${CARD} p-4`}>
            <p className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-navy-600">
              {label}
              <Icon className="h-4 w-4 text-[#128b8b]" aria-hidden />
            </p>
            <p className="mt-3 text-xl font-bold text-[#123d55]">
              {state.status === "success" ? value : "—"}
            </p>
            <p className="mt-1 text-xs text-navy-600">{periodLabel}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3" aria-label="Rincian transaksi bulanan">
        <div>
          <h2 className="text-base font-bold text-[#123d55]">
            Rincian transaksi
          </h2>
          <p className="mt-1 text-xs text-navy-600">
            Nilai nota mengikuti `total_keseluruhan` dari backend.
          </p>
        </div>
        {state.status === "loading" && (
          <div role="status" className={`${CARD} p-8 text-center text-sm text-navy-600`}>
            Memuat transaksi dan rincian barang...
          </div>
        )}
        {state.status === "success" && transactions.length === 0 && (
          <div className={`${CARD} p-8 text-center text-sm text-navy-600`}>
            Tidak ada transaksi untuk pelanggan ini pada {periodLabel}.
          </div>
        )}
        {state.status === "success" &&
          transactions.map((transaction) => (
            <article
              key={transaction.nomor_nota}
              className={`${CARD} overflow-hidden`}
            >
              <header className="flex flex-wrap items-start justify-between gap-3 p-4 lg:px-5">
                <div>
                  <h3 className="font-bold text-[#123d55]">
                    Nota {transaction.nomor_nota}
                  </h3>
                  <p className="mt-1 text-xs text-navy-600">
                    Diterima {formatDate(transaction.tgl_terima)}
                    {transaction.tgl_kirim
                      ? ` · Dikirim ${formatDate(transaction.tgl_kirim)}`
                      : ""}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-navy-600">Total transaksi</p>
                  <p className="font-bold text-[#123d55]">
                    {formatRupiah(transaction.total_keseluruhan)}
                  </p>
                  <p className="text-xs text-navy-600">
                    {formatNumber(transaction.total_item)} item
                  </p>
                </div>
              </header>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-[#f2f4ff] text-xs uppercase tracking-wide text-navy-600">
                    <tr>
                      {[
                        "Barang",
                        "Jumlah reguler",
                        "Jumlah spotting",
                        "Harga normal",
                        "Harga spotting",
                        "Subtotal",
                      ].map((heading) => (
                        <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(transaction.detail ?? []).map((item) => {
                      const barang = normalizeRelation(item.barang);
                      return (
                        <tr key={item.id_detail}>
                          <td className="px-4 py-3 font-medium text-[#123d55]">
                            {barang?.nama_barang ?? "Barang tidak tersedia"}
                          </td>
                          <td className="px-4 py-3">
                            {formatNumber(item.jumlah_reguler)}
                          </td>
                          <td className="px-4 py-3">
                            {formatNumber(item.jumlah_spotting)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {formatRupiah(item.harga_normal)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            {formatRupiah(item.harga_spotting)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#123d55]">
                            {formatRupiah(item.total_harga_barang)}
                          </td>
                        </tr>
                      );
                    })}
                    {!(transaction.detail ?? []).length && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-navy-600">
                          Rincian barang tidak tersedia untuk nota ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </article>
          ))}
      </section>
    </div>
  );
}
