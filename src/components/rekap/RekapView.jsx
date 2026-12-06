"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  RefreshCw,
  RotateCcw,
  Search,
  UsersRound,
  Wallet,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { apiRequestAll } from "@/lib/api";
import {
  getTransactionDateRange,
  groupTransactionsByCustomer,
  sumTransactionTotals,
} from "@/lib/rekap";

const PAGE_SIZE = 10;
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

function getCategoryLabel(category) {
  if (!category) return "—";
  return (
    CATEGORY_LABELS[category.toLowerCase()] ??
    `${category.charAt(0).toUpperCase()}${category.slice(1)}`
  );
}

export default function RekapView({ initialMonth, initialYear }) {
  const router = useRouter();
  const initialPeriod = resolvePeriod(initialMonth, initialYear);
  const [draftPeriod, setDraftPeriod] = useState(initialPeriod);
  const [period, setPeriod] = useState(initialPeriod);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [customerRetry, setCustomerRetry] = useState(0);
  const [reportRetry, setReportRetry] = useState(0);
  const [customers, setCustomers] = useState({
    status: "loading",
    rows: [],
    error: "",
  });
  const [report, setReport] = useState({
    status: "loading",
    rows: [],
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequestAll("/api/pelanggan?limit=100", {
      limit: 100,
      signal: controller.signal,
    })
      .then((rows) => {
        if (active) setCustomers({ status: "success", rows, error: "" });
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setCustomers({ status: "error", rows: [], error: error.message });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [customerRetry]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const { mulai, sampai } = getTransactionDateRange(period);
    const params = new URLSearchParams({ mulai, sampai });

    apiRequestAll(`/api/rekap?${params}`, {
      limit: 100,
      signal: controller.signal,
    })
      .then((rows) => {
        if (active) setReport({ status: "success", rows, error: "" });
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setReport({ status: "error", rows: [], error: error.message });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [period, reportRetry]);

  const customerById = useMemo(
    () => new Map(customers.rows.map((customer) => [customer.id_pelanggan, customer])),
    [customers.rows]
  );
  const rows = useMemo(
    () => groupTransactionsByCustomer(report.rows, customerById),
    [customerById, report.rows]
  );
  const filteredRows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return query
      ? rows.filter((row) => row.nama.toLocaleLowerCase("id-ID").includes(query))
      : rows;
  }, [rows, search]);
  const summary = useMemo(
    () => ({
      transaksi: report.rows.length,
      pelanggan: rows.length,
      tagihan: sumTransactionTotals(report.rows),
    }),
    [report.rows, rows.length]
  );
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const shownRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const first = filteredRows.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = first + shownRows.length - 1;

  function applyFilters(event) {
    event.preventDefault();
    const next = resolvePeriod(draftPeriod.bulan, draftPeriod.tahun);
    setPeriod(next);
    setDraftPeriod(next);
    setReport({ status: "loading", rows: [], error: "" });
    setPage(1);
    router.replace(
      `/rekapitulasi?bulan=${next.bulan}&tahun=${next.tahun}`,
      { scroll: false }
    );
  }

  function resetFilters() {
    const next = currentPeriod();
    setDraftPeriod(next);
    setPeriod(next);
    setReport({ status: "loading", rows: [], error: "" });
    setSearch("");
    setPage(1);
    router.replace(
      `/rekapitulasi?bulan=${next.bulan}&tahun=${next.tahun}`,
      { scroll: false }
    );
  }

  const periodLabel = getPeriodLabel(period);

  return (
    <div className="space-y-4 bg-[#f0f3ff] p-3 lg:p-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-[#087a83]">
          Keuangan
        </p>
        <h1 className="text-2xl font-bold text-[#123d55] lg:text-3xl">
          Rekapitulasi Pembayaran
        </h1>
        <p className="mt-1 text-sm text-navy-600">
          Rekap tagihan pelanggan berdasarkan transaksi periode terpilih.
        </p>
      </header>

      <section className={`${CARD} p-4 lg:p-5`} aria-label="Filter periode">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-bold text-[#123d55]">Filter rekapitulasi</h2>
            <p className="mt-1 text-xs text-navy-600">
              Pilih bulan dan tahun untuk melihat tagihan pelanggan.
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-ink"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Reset
          </button>
        </div>
        <form
          onSubmit={applyFilters}
          className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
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
            <CalendarDays className="h-4 w-4" aria-hidden />
            Tampilkan
          </button>
        </form>
      </section>

      {customers.status === "error" && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          Gagal memuat kategori pelanggan: {customers.error}{" "}
          <button
            type="button"
            onClick={() => {
              setCustomers({ status: "loading", rows: [], error: "" });
              setCustomerRetry((value) => value + 1);
            }}
            className="font-semibold underline"
          >
            Coba lagi
          </button>
        </div>
      )}
      {report.status === "error" && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          Gagal memuat rekap: {report.error}{" "}
          <button
            type="button"
            onClick={() => {
              setReport({ status: "loading", rows: [], error: "" });
              setReportRetry((value) => value + 1);
            }}
            className="font-semibold underline"
          >
            Coba lagi
          </button>
        </div>
      )}

      <section
        aria-label="Ringkasan periode"
        className="grid gap-3 sm:grid-cols-3"
      >
        {[
          {
            label: "Total tagihan",
            value: summary.tagihan,
            icon: Wallet,
            format: formatRupiah,
          },
          {
            label: "Jumlah transaksi",
            value: summary.transaksi,
            icon: CalendarDays,
            format: formatNumber,
          },
          {
            label: "Pelanggan aktif",
            value: summary.pelanggan,
            icon: UsersRound,
            format: formatNumber,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className={`${CARD} p-4`}>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-600">
                  {item.label}
                </p>
                <Icon className="h-4 w-4 text-[#128b8b]" aria-hidden />
              </div>
              <p className="mt-3 text-xl font-bold text-[#123d55]">
                {report.status === "success" ? item.format(item.value) : "—"}
              </p>
              <p className="mt-1 text-xs text-navy-600">{periodLabel}</p>
            </div>
          );
        })}
      </section>

      <section className={CARD} aria-label="Daftar rekap pelanggan">
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:justify-between lg:p-5">
          <div>
            <h2 className="text-base font-bold text-[#123d55]">
              Tagihan per pelanggan
            </h2>
            <p className="mt-1 text-xs text-navy-600">
              Total dihitung dari nilai transaksi backend pada {periodLabel}.
            </p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <span className="sr-only">Cari nama pelanggan</span>
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
              aria-hidden
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama pelanggan"
              className="w-full rounded-lg border border-line bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ink/15"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[700px] text-left text-sm"
            aria-busy={report.status === "loading"}
          >
            <thead className="bg-[#f2f4ff] text-xs uppercase tracking-wide text-navy-600">
              <tr>
                {[
                  "Pelanggan",
                  "Kategori",
                  "Jumlah transaksi",
                  "Total tagihan",
                  "Detail",
                ].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3.5 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.status === "loading" && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-navy-600">
                    Memuat rekap {periodLabel}...
                  </td>
                </tr>
              )}
              {report.status === "success" &&
                shownRows.map((row) => (
                  <tr key={row.id} className="odd:bg-white even:bg-[#fbfcff]">
                    <td className="px-4 py-3.5 font-semibold text-[#123d55]">
                      {row.nama}
                    </td>
                    <td className="px-4 py-3.5">
                      {row.kategori ? (
                        <Badge tone={row.kategori === "villa" ? "green" : "blue"}>
                          {getCategoryLabel(row.kategori)}
                        </Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {formatNumber(row.jumlahTransaksi)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#123d55]">
                      {formatRupiah(row.totalTagihan)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/rekapitulasi/${encodeURIComponent(row.id)}?bulan=${period.bulan}&tahun=${period.tahun}`}
                        aria-label={`Lihat rekap ${row.nama}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8f4f7] px-3 py-2 text-xs font-semibold text-[#087a83] hover:bg-[#d8eef0]"
                      >
                        Lihat detail
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    </td>
                  </tr>
                ))}
              {report.status === "success" && filteredRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-sm text-navy-600">
                    {report.rows.length === 0
                      ? `Tidak ada transaksi pada ${periodLabel}.`
                      : "Tidak ada pelanggan yang cocok dengan pencarian."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-navy-600 lg:p-5">
          <p>
            {report.status === "success"
              ? `Menampilkan ${first}-${Math.max(first, last)} dari ${filteredRows.length} pelanggan`
              : "Data rekap belum tersedia."}
          </p>
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </footer>
      </section>
    </div>
  );
}
