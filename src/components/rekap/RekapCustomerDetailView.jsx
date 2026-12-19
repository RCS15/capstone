"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Phone,
  Printer,
  RefreshCw,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import { apiRequest, apiRequestAll } from "@/lib/api";
import {
  groupTransactionsByDay,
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
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "—";

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    })
      .formatToParts(date)
      .map(({ type, value: part }) => [type, part])
  );
  return `${parts.day}-${parts.month}-${parts.year}`;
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

        if (active) {
          setState({
            status: "success",
            data: {
              customer: customerResult.data,
              transactions,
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
  const dailyTransactions = groupTransactionsByDay(transactions);
  const categoryLabel = getCategoryLabel(customer?.kategori);
  const periodLabel = getPeriodLabel(period);
  const invoiceNumber = `BPL-${period.tahun}${period.bulan}-${id
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase()}`;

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
    <div className="space-y-4 bg-[#f0f3ff] p-3 lg:p-5 print:bg-white print:p-0">
      <header className={`${CARD} p-4 lg:p-5 print:hidden`}>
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
              Rekapitulasi / Nota bulanan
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

      <section
        className={`${CARD} p-4 lg:p-5 print:hidden`}
        aria-label="Filter periode rekap"
      >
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
        <div
          role="alert"
          className="rounded-lg bg-red-50 p-4 text-sm text-danger print:hidden"
        >
          Gagal memuat nota bulanan: {state.error}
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

      {state.status === "loading" && (
        <div role="status" className={`${CARD} p-8 text-center text-sm text-navy-600 print:hidden`}>
          Menyiapkan nota bulanan...
        </div>
      )}

      {state.status === "success" && transactions.length === 0 && (
        <div className={`${CARD} p-8 text-center text-sm text-navy-600 print:hidden`}>
          Tidak ada transaksi untuk pelanggan ini pada {periodLabel}.
        </div>
      )}

      {state.status === "success" && transactions.length > 0 && (
        <article
          className={`${CARD} space-y-6 p-4 lg:p-8 print:border-0 print:p-0 print:shadow-none`}
          aria-label="Nota tagihan bulanan"
        >
          <header className="flex flex-col gap-5 border-b border-line pb-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-center gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#087a83]">
                  Bali Puspa Laundry
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#123d55] sm:text-2xl">
                  Nota Tagihan Bulanan
                </h2>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <dl className="grid min-w-0 flex-1 grid-cols-2 gap-x-5 rounded-lg border border-line bg-[#f8fafc] px-4 py-3 text-sm sm:flex-none">
                <div className="min-w-0">
                  <dt className="text-xs text-navy-600">No. Tagihan</dt>
                  <dd className="mt-1 break-all font-semibold text-[#123d55]">
                    {invoiceNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-navy-600">Periode</dt>
                  <dd className="mt-1 font-semibold text-[#123d55]">
                    {periodLabel}
                  </dd>
                </div>
              </dl>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#083e56] px-4 py-2.5 text-sm font-semibold text-white print:hidden"
            >
              <Printer className="h-4 w-4" aria-hidden />
              Cetak nota bulanan
            </button>
            </div>
          </header>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-navy-600">
                Ditagihkan kepada
              </p>
              <p className="mt-1 font-bold text-[#123d55]">
                {customer?.nama_pelanggan}
              </p>
              <p className="text-sm text-navy-600">{categoryLabel}</p>
              {customer?.alamat && (
                <p className="mt-1 text-sm text-navy-600">{customer.alamat}</p>
              )}
              {customer?.no_telepon && (
                <p className="text-sm text-navy-600">{customer.no_telepon}</p>
              )}
            </div>
            <div className="rounded-lg bg-[#f2f4ff] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-navy-600">
                Ringkasan tagihan
              </p>
              <div className="mt-2 flex justify-between gap-4 text-sm">
                <span>Jumlah transaksi</span>
                <b>{formatNumber(transactions.length)}</b>
              </div>
              <div className="mt-1 flex justify-between gap-4 text-sm">
                <span>Jumlah item</span>
                <b>{formatNumber(totalItem)}</b>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm print:min-w-0">
              <thead className="bg-[#f2f4ff] text-xs uppercase tracking-wide text-navy-600">
                <tr>
                  {["Tanggal", "No. Nota", "Jumlah (PCS)", "Total (Rp)"].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-3 font-semibold print:px-2 print:py-2"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {dailyTransactions.map((day) => (
                  <tr key={day.tanggal}>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-[#123d55] print:px-2 print:py-2">
                      {formatDate(day.tanggal)}
                    </td>
                    <td className="px-4 py-3 print:px-2 print:py-2">
                      {day.nomorNota.length
                        ? day.nomorNota.map((nomor) => (
                            <span key={nomor} className="block">
                              {nomor}
                            </span>
                          ))
                        : "—"}
                    </td>
                    <td className="px-4 py-3 print:px-2 print:py-2">
                      {formatNumber(day.jumlahPcs)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-[#123d55] print:px-2 print:py-2">
                      {formatNumber(day.total)}
                    </td>
                  </tr>
                ))}
                {dailyTransactions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-navy-600">
                      Tidak ada transaksi untuk periode ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end border-t border-line pt-4">
            <div className="w-full max-w-sm">
              <p className="flex justify-between gap-4 text-lg font-bold text-[#123d55]">
                <span>Total tagihan bulanan</span>
                <span>{formatRupiah(totalTagihan)}</span>
              </p>
            </div>
          </div>

          <footer className="grid gap-8 border-t border-line pt-5 text-sm text-[#123d55] sm:grid-cols-2 print:break-inside-avoid">
            <section aria-label="Informasi rekening pembayaran">
              <p className="font-bold">Informasi pembayaran</p>
              <p className="mt-2 font-semibold">BCA</p>
              <p>No. Rekening: 7700349157</p>
              <p>a.n. Ni Putu Puspa Chandra Sari</p>
            </section>
            <section
              aria-label="Tanda tangan"
              className="text-left sm:text-center"
            >
              <p className="font-bold uppercase">Bali Puspa Laundry</p>
              <p className="mt-1 text-xs text-navy-600">Tanda tangan</p>
              <div className="mx-auto h-16 max-w-56 border-b border-[#123d55]" />
              <p className="mt-2 font-semibold uppercase">Ni Nyoman Yastini</p>
            </section>
          </footer>
        </article>
      )}
    </div>
  );
}
