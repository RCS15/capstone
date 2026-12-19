"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  Eye,
  Plus,
  Search,
} from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { apiRequest } from "@/lib/api";

const PAGE_SIZES = [10, 25, 50];
const selectClass =
  "rounded-lg bg-surface px-3 py-1.5 text-sm text-ink outline-none focus:ring-2 focus:ring-ink/15";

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
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeZone: "Asia/Makassar",
      }).format(date);
}

function getCustomer(transaction) {
  return Array.isArray(transaction.pelanggan)
    ? transaction.pelanggan[0] ?? null
    : transaction.pelanggan;
}

export default function TransactionsView() {
  const [query, setQuery] = useState("");
  const [mulai, setMulai] = useState("");
  const [sampai, setSampai] = useState("");
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [state, setState] = useState({
    status: "loading",
    rows: [],
    total: 0,
    totalPages: 1,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(perPage),
      });
      if (query.trim()) params.set("q", query.trim());
      if (mulai) params.set("mulai", mulai);
      if (sampai) params.set("sampai", sampai);

      try {
        const result = await apiRequest(`/api/transaksi?${params}`, {
          signal: controller.signal,
        });
        if (active) {
          setState({
            status: "success",
            rows: result.data ?? [],
            total: result.pagination?.total ?? 0,
            totalPages: Math.max(1, result.pagination?.total_pages ?? 1),
            error: "",
          });
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setState({
            status: "error",
            rows: [],
            total: 0,
            totalPages: 1,
            error: error.message,
          });
        }
      }
    }, query ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [mulai, page, perPage, query, refresh, sampai]);

  function changeFilter(change) {
    setState((current) => ({ ...current, status: "loading", error: "" }));
    setPage(1);
    change();
  }

  function retry() {
    setState((current) => ({ ...current, status: "loading", error: "" }));
    setRefresh((value) => value + 1);
  }

  const rows = state.rows;
  const totalItems = rows.reduce(
    (total, transaction) => total + (Number(transaction.total_item) || 0),
    0
  );
  const totalValue = rows.reduce(
    (total, transaction) =>
      total + (Number(transaction.total_keseluruhan) || 0),
    0
  );
  const first = state.total ? (page - 1) * perPage + 1 : 0;
  const last = first + rows.length - 1;

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Pusat transaksi
          </p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">
            Manajemen Transaksi
          </h1>
          <p className="mt-1 max-w-md text-sm text-navy-600">
            Daftar nota, tanggal penerimaan, jumlah item, dan nilai transaksi dari database.
          </p>
        </div>
        <Link
          href="/transaksi/tambah"
          className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Tambah Transaksi
        </Link>
      </header>

      <section
        aria-label="Ringkasan transaksi pada halaman"
        className="grid gap-3 sm:grid-cols-3"
      >
        {[
          [
            "Total nota sesuai filter",
            state.status === "success" ? formatNumber(state.total) : "—",
          ],
          [
            "Total item halaman ini",
            state.status === "success" ? formatNumber(totalItems) : "—",
          ],
          [
            "Nilai transaksi halaman ini",
            state.status === "success" ? formatRupiah(totalValue) : "—",
          ],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">
              {label}
            </p>
            <p className="mt-2 text-xl font-bold text-ink">{value}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl bg-white">
        <div className="space-y-4 p-4 lg:p-5">
          <div className="grid gap-3 lg:grid-cols-[minmax(240px,1fr)_auto_auto]">
            <label className="relative block">
              <span className="sr-only">Cari nomor nota</span>
              <Search
                className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
                aria-hidden
              />
              <input
                value={query}
                onChange={(event) =>
                  changeFilter(() => setQuery(event.target.value))
                }
                placeholder="Cari nomor nota"
                className="w-full rounded-xl bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/15"
              />
            </label>
            <label className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs text-navy-600">
              <CalendarDays className="h-4 w-4 shrink-0 text-ink" aria-hidden />
              <span>Tanggal mulai</span>
              <input
                aria-label="Tanggal mulai"
                type="date"
                value={mulai}
                max={sampai || undefined}
                onChange={(event) =>
                  changeFilter(() => setMulai(event.target.value))
                }
                className="min-w-0 bg-transparent text-sm text-ink outline-none"
              />
            </label>
            <label className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs text-navy-600">
              <CalendarDays className="h-4 w-4 shrink-0 text-ink" aria-hidden />
              <span>Tanggal akhir</span>
              <input
                aria-label="Tanggal akhir"
                type="date"
                value={sampai}
                min={mulai || undefined}
                onChange={(event) =>
                  changeFilter(() => setSampai(event.target.value))
                }
                className="min-w-0 bg-transparent text-sm text-ink outline-none"
              />
            </label>
          </div>

          {state.status === "error" && (
            <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
              {state.error}
              <button
                type="button"
                onClick={retry}
                className="ml-2 font-semibold underline"
              >
                Coba lagi
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table
              className="w-full min-w-[760px] text-left text-sm"
              aria-busy={state.status === "loading"}
            >
              <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
                <tr>
                  {[
                    "Nomor nota",
                    "Tanggal terima",
                    "Tanggal kirim",
                    "Pelanggan",
                    "Total item",
                    "Total transaksi",
                    "Aksi",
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
                {state.status === "loading" && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-navy-600">
                      Memuat transaksi...
                    </td>
                  </tr>
                )}
                {state.status === "success" &&
                  rows.map((transaction) => {
                    const customer = getCustomer(transaction);
                    return (
                      <tr
                        key={transaction.nomor_nota}
                        className="odd:bg-white even:bg-surface/40"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink">
                          {transaction.nomor_nota}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          {formatDate(transaction.tgl_terima)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          {formatDate(transaction.tgl_kirim)}
                        </td>
                        <td className="px-4 py-3.5 font-medium text-ink">
                          {customer?.nama_pelanggan ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          {formatNumber(transaction.total_item)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink">
                          {formatRupiah(transaction.total_keseluruhan)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/transaksi/${encodeURIComponent(transaction.nomor_nota)}`}
                            aria-label={`Lihat nota ${transaction.nomor_nota}`}
                            className="inline-flex rounded-lg p-2 text-navy-600 hover:bg-surface"
                          >
                            <Eye className="h-[18px] w-[18px]" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                {state.status === "success" && rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-navy-600">
                      Tidak ada transaksi yang cocok dengan filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-sm text-navy-600">
          <p>
            Menampilkan <b>{first}-{Math.max(first, last)}</b> dari{" "}
            <b>{formatNumber(state.total)}</b> transaksi
          </p>
          <label className="flex items-center gap-2">
            Tampilkan:
            <span className="relative">
              <select
                value={perPage}
                onChange={(event) => {
                  changeFilter(() => setPerPage(Number(event.target.value)));
                }}
                className={`${selectClass} appearance-none pr-8`}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} per halaman
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
                aria-hidden
              />
            </span>
          </label>
        </div>
        <Pagination
          page={page}
          totalPages={state.totalPages}
          onChange={(nextPage) => {
            setState((current) => ({
              ...current,
              status: "loading",
              error: "",
            }));
            setPage(nextPage);
          }}
        />
      </footer>
    </div>
  );
}
