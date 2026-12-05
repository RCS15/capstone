"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  ChevronDown,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import StatCard from "@/components/ui/StatCard";
import Pagination from "@/components/ui/Pagination";
import { apiRequest } from "@/lib/api";
import CustomerFormModal from "./CustomerFormModal";
import DeleteCustomerModal from "./DeleteCustomerModal";

const PAGE_SIZE = 10;
const CATEGORY_LABELS = { villa: "Villa", spa: "Spa" };
const selectClass =
  "w-full appearance-none rounded-xl bg-surface px-4 py-3 pr-10 text-sm outline-none focus:ring-2 focus:ring-ink/15";

function initials(name) {
  return (name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeZone: "Asia/Makassar",
      }).format(date);
}

function LoadingRows() {
  return (
    <tr>
      <td colSpan={6} className="px-5 py-12 text-center text-sm text-navy-600">
        Memuat data pelanggan...
      </td>
    </tr>
  );
}

export default function CustomersView() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [summaryRefresh, setSummaryRefresh] = useState(0);
  const [list, setList] = useState({
    status: "loading",
    rows: [],
    total: 0,
    totalPages: 1,
    error: "",
  });
  const [summary, setSummary] = useState({
    status: "loading",
    counts: null,
    error: "",
  });
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (query.trim()) params.set("q", query.trim());
      if (category) params.set("kategori", category);

      try {
        const result = await apiRequest(`/api/pelanggan?${params}`, {
          signal: controller.signal,
        });
        if (active) {
          setList({
            status: "success",
            rows: result.data ?? [],
            total: result.total ?? 0,
            totalPages: Math.max(1, result.total_pages ?? 1),
            error: "",
          });
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setList({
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
  }, [category, page, query, refresh]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({ page: "1", limit: "1" });

    Promise.all([
      apiRequest(`/api/pelanggan?${params}`, { signal: controller.signal }),
      apiRequest(`/api/pelanggan?${params}&kategori=villa`, {
        signal: controller.signal,
      }),
      apiRequest(`/api/pelanggan?${params}&kategori=spa`, {
        signal: controller.signal,
      }),
    ])
      .then(([all, villa, spa]) => {
        if (active) {
          setSummary({
            status: "success",
            counts: {
              total: all.total ?? 0,
              villa: villa.total ?? 0,
              spa: spa.total ?? 0,
            },
            error: "",
          });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setSummary({ status: "error", counts: null, error: error.message });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [summaryRefresh]);

  function beginListReload() {
    setList((current) => ({ ...current, status: "loading", error: "" }));
  }

  function retry() {
    beginListReload();
    setRefresh((value) => value + 1);
  }

  async function saveCustomer(payload) {
    const customer = form === "new" ? null : form;
    await apiRequest(
      customer ? `/api/pelanggan/${customer.id_pelanggan}` : "/api/pelanggan",
      {
        method: customer ? "PUT" : "POST",
        body: payload,
      }
    );

    setForm(null);
    if (!customer) {
      setQuery("");
      setCategory("");
      setPage(1);
    }
    beginListReload();
    setRefresh((value) => value + 1);
    setSummary({ status: "loading", counts: null, error: "" });
    setSummaryRefresh((value) => value + 1);
  }

  async function deleteCustomer() {
    await apiRequest(`/api/pelanggan/${del.id_pelanggan}`, {
      method: "DELETE",
    });

    setDel(null);
    if (list.rows.length === 1 && page > 1) setPage((value) => value - 1);
    beginListReload();
    setRefresh((value) => value + 1);
    setSummary({ status: "loading", counts: null, error: "" });
    setSummaryRefresh((value) => value + 1);
  }

  const tabs = [
    { key: "", label: `Semua (${summary.counts?.total ?? "—"})` },
    { key: "villa", label: `Villa (${summary.counts?.villa ?? "—"})` },
    { key: "spa", label: `Spa (${summary.counts?.spa ?? "—"})` },
  ];
  const start = list.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = start + list.rows.length - 1;

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Direktori pelanggan
          </p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">
            Data Pelanggan
          </h1>
          <p className="mt-1 text-sm text-navy-600">
            Kelola pelanggan kategori Villa dan Spa.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm("new")}
          className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Tambah Pelanggan
        </button>
      </header>

      {summary.status === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          Gagal memuat ringkasan pelanggan: {summary.error}
          <button
            type="button"
            className="ml-2 font-semibold underline"
            onClick={() => {
              setSummary({ status: "loading", counts: null, error: "" });
              setSummaryRefresh((value) => value + 1);
            }}
          >
            Coba lagi
          </button>
        </p>
      )}

      {summary.status === "success" && (
        <section
          aria-label="Ringkasan pelanggan"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <StatCard
            label="Total pelanggan"
            value={summary.counts.total.toLocaleString("id-ID")}
            unit="pelanggan"
            icon={Users}
          />
          <StatCard
            label="Kategori Villa"
            value={summary.counts.villa.toLocaleString("id-ID")}
            unit="pelanggan"
            icon={Building2}
          />
          <StatCard
            label="Kategori Spa"
            value={summary.counts.spa.toLocaleString("id-ID")}
            unit="pelanggan"
            icon={UserRound}
          />
        </section>
      )}

      <section className="rounded-xl bg-white">
        <div className="space-y-4 p-4 lg:p-5">
          <label className="relative block">
            <span className="sr-only">Cari nama pelanggan</span>
            <Search
              className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
              aria-hidden
            />
            <input
              value={query}
              onChange={(event) => {
                beginListReload();
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Cari nama pelanggan"
              className="w-full rounded-xl bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/15"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter kategori pelanggan"
              className="inline-flex rounded-xl bg-surface p-1"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.key || "all"}
                  type="button"
                  role="tab"
                  aria-selected={category === tab.key}
                  onClick={() => {
                    beginListReload();
                    setCategory(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-lg px-4 py-2 text-sm font-medium ${
                    category === tab.key
                      ? "bg-white text-ink shadow-sm"
                      : "text-navy-600"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            {list.status === "success" && (
              <p className="text-sm text-navy-600">
                Menampilkan {list.rows.length} dari {list.total} pelanggan
              </p>
            )}
          </div>
        </div>

        {list.status === "error" && (
          <div className="px-5 pb-3" role="alert">
            <p className="text-sm text-danger">{list.error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-2 text-sm font-semibold text-ink underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[780px] text-left text-sm"
            aria-busy={list.status === "loading"}
          >
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>
                {[
                  "Nama pelanggan",
                  "Alamat",
                  "Nomor telepon",
                  "Kategori",
                  "Dibuat",
                  "Aksi",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-5 py-3.5 font-semibold"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.status === "loading" ? (
                <LoadingRows />
              ) : (
                list.rows.map((customer) => (
                  <tr key={customer.id_pelanggan} className="odd:bg-white even:bg-surface/40">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden
                          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-ink ${
                            customer.kategori === "villa"
                              ? "bg-mint-soft"
                              : "bg-sky-100"
                          }`}
                        >
                          {initials(customer.nama_pelanggan)}
                        </span>
                        <p className="font-semibold text-ink">
                          {customer.nama_pelanggan}
                        </p>
                      </div>
                    </td>
                    <td className="max-w-64 px-5 py-4 text-navy-600">
                      <span className="line-clamp-2">
                        {customer.alamat || "—"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-medium">
                      {customer.no_telepon || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          customer.kategori === "villa"
                            ? "bg-mint-soft text-ink"
                            : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {CATEGORY_LABELS[customer.kategori] ?? customer.kategori}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-navy-600">
                      {formatDate(customer.created_at)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-1 text-navy-600">
                        <Link
                          href={`/pelanggan/${customer.id_pelanggan}`}
                          aria-label={`Lihat ${customer.nama_pelanggan}`}
                          className="rounded-lg p-2 hover:bg-surface"
                        >
                          <Eye className="h-[18px] w-[18px]" />
                        </Link>
                        <button
                          type="button"
                          aria-label={`Edit ${customer.nama_pelanggan}`}
                          onClick={() => setForm(customer)}
                          className="rounded-lg p-2 hover:bg-surface"
                        >
                          <Pencil className="h-[18px] w-[18px]" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${customer.nama_pelanggan}`}
                          onClick={() => setDel(customer)}
                          className="rounded-lg p-2 hover:bg-red-50 hover:text-danger"
                        >
                          <Trash2 className="h-[18px] w-[18px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
              {list.status === "success" && list.rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-navy-600">
                    Tidak ada pelanggan yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-navy-600">
            Menampilkan <b>{start}-{Math.max(start, end)}</b> dari{" "}
            <b>{list.total}</b> pelanggan
          </p>
          <Pagination
            page={page}
            totalPages={list.totalPages}
            onChange={(nextPage) => {
              beginListReload();
              setPage(nextPage);
            }}
          />
        </footer>
      </section>

      {form && (
        <CustomerFormModal
          customer={form === "new" ? null : form}
          onSave={saveCustomer}
          onClose={() => setForm(null)}
        />
      )}
      {del && (
        <DeleteCustomerModal
          customer={del}
          onClose={() => setDel(null)}
          onConfirm={deleteCustomer}
        />
      )}
    </div>
  );
}
