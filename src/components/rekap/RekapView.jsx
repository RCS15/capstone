"use client";

import { useEffect, useMemo, useState } from "react";
import { Printer, RefreshCw, RotateCcw } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { apiRequestAll } from "@/lib/api";

const PAGE_SIZE = 6;
const card = "rounded-xl bg-white p-5";
const labelClass =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-navy-600";
const selectClass =
  "w-full rounded-xl bg-surface px-4 py-3 text-sm font-medium outline-none focus:ring-2 focus:ring-ink/15";

function currentPeriod() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function defaultFilters() {
  return { period: currentPeriod(), customer: "" };
}

function getDateRange(period) {
  const [year, month] = period.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    mulai: `${period}-01`,
    sampai: `${period}-${String(lastDay).padStart(2, "0")}`,
  };
}

function formatRupiah(value) {
  return `Rp ${(Number(value) || 0).toLocaleString("id-ID")}`;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function LoadingRow({ message }) {
  return (
    <tr>
      <td colSpan={6} className="px-5 py-12 text-center text-sm text-navy-600">
        {message}
      </td>
    </tr>
  );
}

export default function RekapView() {
  const [draft, setDraft] = useState(defaultFilters);
  const [filters, setFilters] = useState(defaultFilters);
  const [customers, setCustomers] = useState({
    state: "loading",
    rows: [],
    error: "",
  });
  const [report, setReport] = useState({
    state: "loading",
    rows: [],
    error: "",
  });
  const [customerRetry, setCustomerRetry] = useState(0);
  const [reportRetry, setReportRetry] = useState(0);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequestAll("/api/pelanggan?limit=100", {
      limit: 100,
      signal: controller.signal,
    })
      .then((rows) => {
        if (active) {
          setCustomers({ state: "success", rows, error: "" });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setCustomers({ state: "error", rows: [], error: error.message });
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
    const { mulai, sampai } = getDateRange(filters.period);
    const params = new URLSearchParams({ mulai, sampai });
    if (filters.customer) params.set("pelanggan", filters.customer);

    apiRequestAll(`/api/rekap?${params}`, {
      limit: 100,
      signal: controller.signal,
    })
      .then((rows) => {
        if (active) {
          setReport({ state: "success", rows, error: "" });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setReport({ state: "error", rows: [], error: error.message });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [filters, reportRetry]);

  const customerById = useMemo(
    () => new Map(customers.rows.map((customer) => [customer.id_pelanggan, customer])),
    [customers.rows]
  );
  const summary = useMemo(
    () => ({
      nota: report.rows.length,
      item: report.rows.reduce(
        (total, transaction) => total + (Number(transaction.total_item) || 0),
        0
      ),
      total: report.rows.reduce(
        (total, transaction) =>
          total + (Number(transaction.total_keseluruhan) || 0),
        0
      ),
    }),
    [report.rows]
  );

  const totalPages = Math.max(1, Math.ceil(report.rows.length / PAGE_SIZE));
  const shown = report.rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const start = report.rows.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = start + shown.length - 1;
  const [year, month] = filters.period.split("-").map(Number);
  const periodLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));

  function applyFilters(event) {
    event.preventDefault();
    setReport({ state: "loading", rows: [], error: "" });
    setFilters(draft);
    setPage(1);
    setReportRetry((value) => value + 1);
  }

  function resetFilters() {
    const next = defaultFilters();
    setDraft(next);
    setFilters(next);
    setReport({ state: "loading", rows: [], error: "" });
    setPage(1);
    setReportRetry((value) => value + 1);
  }

  function retryReport() {
    setReport({ state: "loading", rows: [], error: "" });
    setReportRetry((value) => value + 1);
  }

  const stats = [
    ["Total nota", summary.nota, "nota"],
    ["Total item", summary.item, "item"],
    ["Nilai transaksi", summary.total, "Rupiah"],
  ];

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Data transaksi
          </p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">
            Rekapitulasi Transaksi
          </h1>
          <p className="mt-1 max-w-xl text-sm text-navy-600">
            Ringkasan nota, jumlah item, dan nilai transaksi dari database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Printer className="h-4 w-4" aria-hidden />
          Cetak Rekap
        </button>
      </header>

      {customers.state === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          Gagal memuat daftar pelanggan: {customers.error}{" "}
          <button
            type="button"
            onClick={() => {
              setCustomers({ state: "loading", rows: [], error: "" });
              setCustomerRetry((value) => value + 1);
            }}
            className="font-semibold underline"
          >
            Coba lagi
          </button>
        </p>
      )}

      <section className={card} aria-label="Filter rekapitulasi">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Filter Transaksi</h2>
            <p className="text-sm text-navy-600">
              Pilih periode dan pelanggan untuk melihat nota terkait.
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-sm font-medium text-navy-600 hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset
          </button>
        </div>

        <form
          onSubmit={applyFilters}
          className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_2fr_auto]"
        >
          <div>
            <label htmlFor="rekap-period" className={labelClass}>
              Periode
            </label>
            <input
              id="rekap-period"
              type="month"
              required
              value={draft.period}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  period: event.target.value,
                }))
              }
              className={selectClass}
            />
          </div>
          <div>
            <label htmlFor="rekap-customer" className={labelClass}>
              Pelanggan
            </label>
            <select
              id="rekap-customer"
              value={draft.customer}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  customer: event.target.value,
                }))
              }
              className={selectClass}
            >
              <option value="">Semua pelanggan</option>
              {customers.rows.map((customer) => (
                <option
                  key={customer.id_pelanggan}
                  value={customer.id_pelanggan}
                >
                  {customer.nama_pelanggan} (
                  {customer.kategori === "villa" ? "Villa" : "Spa"})
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white"
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Tampilkan
          </button>
        </form>

        <p className="mt-4 rounded-lg bg-surface px-4 py-2.5 text-sm text-navy-600">
          Periode: <b className="text-ink">{periodLabel}</b>
          {filters.customer && (
            <>
              {" "}
              · Pelanggan:{" "}
              <b className="text-ink">
                {customerById.get(filters.customer)?.nama_pelanggan ?? "—"}
              </b>
            </>
          )}
        </p>
      </section>

      <section
        aria-label="Ringkasan transaksi"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {stats.map(([label, value, unit]) => (
          <div key={label} className="rounded-xl bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">
              {label}
            </p>
            <p className="mt-3 break-words text-2xl font-bold text-ink">
              {report.state !== "success"
                ? "—"
                : unit === "Rupiah"
                  ? formatRupiah(value)
                  : value.toLocaleString("id-ID")}
            </p>
            <p className="mt-1 text-xs text-navy-600">
              {unit === "Rupiah" ? "berdasarkan nota" : unit}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl bg-white" aria-label="Daftar transaksi">
        <div className="p-5 pb-3">
          <h2 className="text-lg font-bold text-ink">Rincian Nota</h2>
          <p className="text-sm text-navy-600">
            Transaksi untuk {periodLabel}
          </p>
        </div>
        {report.state === "error" && (
          <div role="alert" className="px-5 pb-4 text-sm text-danger">
            Gagal memuat rekap: {report.error}{" "}
            <button
              type="button"
              onClick={retryReport}
              className="font-semibold underline"
            >
              Coba lagi
            </button>
          </div>
        )}
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[780px] text-left text-sm"
            aria-busy={report.state === "loading"}
          >
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>
                {[
                  "Nomor nota",
                  "Pelanggan",
                  "Tanggal terima",
                  "Tanggal kirim",
                  "Total item",
                  "Total transaksi",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-4 py-3.5 font-semibold"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {report.state === "loading" ? (
                <LoadingRow message="Memuat rekap transaksi..." />
              ) : report.state === "error" ? (
                <LoadingRow message="Data rekap belum dapat ditampilkan." />
              ) : (
                shown.map((transaction) => {
                  const customer = Array.isArray(transaction.pelanggan)
                    ? transaction.pelanggan[0]
                    : transaction.pelanggan;
                  const category = customerById.get(
                    transaction.id_pelanggan
                  )?.kategori;

                  return (
                    <tr
                      key={transaction.nomor_nota}
                      className="odd:bg-white even:bg-surface/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-ink">
                        {transaction.nomor_nota}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink">
                          {customer?.nama_pelanggan ?? "Pelanggan tidak tersedia"}
                        </p>
                        {category && (
                          <Badge tone={category === "villa" ? "green" : "blue"}>
                            {category === "villa" ? "Villa" : "Spa"}
                          </Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-navy-600">
                        {formatDate(transaction.tgl_terima)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-navy-600">
                        {formatDate(transaction.tgl_kirim)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {(Number(transaction.total_item) || 0).toLocaleString(
                          "id-ID"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-ink">
                        {formatRupiah(transaction.total_keseluruhan)}
                      </td>
                    </tr>
                  );
                })
              )}
              {report.state === "success" && report.rows.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-navy-600"
                  >
                    Tidak ada transaksi untuk filter yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm text-navy-600">
          <p>
            {report.state === "success" ? (
              <>
                Menampilkan {start}-{Math.max(start, end)} dari{" "}
                {report.rows.length} nota
              </>
            ) : (
              "Data rekap belum tersedia."
            )}
          </p>
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={setPage}
          />
        </footer>
      </section>
    </div>
  );
}
