"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserRound,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import { apiRequest } from "@/lib/api";
import CustomerFormModal from "./CustomerFormModal";
import DeleteCustomerModal from "./DeleteCustomerModal";

const CATEGORY_LABELS = { villa: "Villa", spa: "Spa" };
const PAGE_SIZE = 10;
const card = "rounded-xl bg-white p-5";
const label = "text-[11px] font-semibold uppercase tracking-wider text-navy-600";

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
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeZone: "Asia/Makassar",
      }).format(date);
}

function formatRupiah(value) {
  return `Rp ${(Number(value) || 0).toLocaleString("id-ID")}`;
}

function Info({ icon: Icon, label: title, children }) {
  return (
    <div>
      <p className={`${label} flex items-center gap-1.5`}>
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {title}
      </p>
      <div className="mt-1.5 break-words text-sm font-medium text-ink">
        {children || <span className="text-navy-400">—</span>}
      </div>
    </div>
  );
}

export default function CustomerDetailView({ id }) {
  const router = useRouter();
  const [profileRetry, setProfileRetry] = useState(0);
  const [transactionPage, setTransactionPage] = useState(1);
  const [transactionRetry, setTransactionRetry] = useState(0);
  const [customerState, setCustomerState] = useState({
    status: "loading",
    data: null,
    error: "",
    notFound: false,
  });
  const [transactionState, setTransactionState] = useState({
    status: "loading",
    rows: [],
    total: 0,
    totalPages: 1,
    error: "",
  });
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest(`/api/pelanggan/${encodeURIComponent(id)}`, {
      signal: controller.signal,
    })
      .then((result) => {
        if (active) {
          setCustomerState({
            status: "success",
            data: result.data,
            error: "",
            notFound: false,
          });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setCustomerState({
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
  }, [id, profileRetry]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const params = new URLSearchParams({
      pelanggan: id,
      page: String(transactionPage),
      limit: String(PAGE_SIZE),
    });

    apiRequest(`/api/transaksi?${params}`, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setTransactionState({
            status: "success",
            rows: result.data ?? [],
            total: result.pagination?.total ?? 0,
            totalPages: Math.max(1, result.pagination?.total_pages ?? 1),
            error: "",
          });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setTransactionState({
            status: "error",
            rows: [],
            total: 0,
            totalPages: 1,
            error: error.message,
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [id, transactionPage, transactionRetry]);

  async function saveCustomer(payload) {
    const result = await apiRequest(`/api/pelanggan/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: payload,
    });
    setCustomerState({
      status: "success",
      data: result.data,
      error: "",
      notFound: false,
    });
    setEdit(false);
  }

  async function deleteCustomer() {
    await apiRequest(`/api/pelanggan/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    router.push("/pelanggan");
  }

  if (customerState.status === "loading") {
    return (
      <div role="status" className="p-8 text-sm text-navy-600">
        Memuat data pelanggan...
      </div>
    );
  }

  if (customerState.status === "error") {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-ink">
          {customerState.notFound
            ? "Pelanggan tidak ditemukan"
            : "Gagal memuat data pelanggan"}
        </h1>
        <p role="alert" className="mt-2 text-sm text-danger">
          {customerState.error}
        </p>
        {!customerState.notFound && (
          <button
            type="button"
            onClick={() => setProfileRetry((value) => value + 1)}
            className="mt-3 text-sm font-semibold text-ink underline"
          >
            Coba lagi
          </button>
        )}
        <Link
          href="/pelanggan"
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-ink underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Kembali ke Daftar Pelanggan
        </Link>
      </div>
    );
  }

  const customer = customerState.data;
  const categoryLabel =
    CATEGORY_LABELS[customer.kategori] ?? customer.kategori;

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <Link
            href="/pelanggan"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-600 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Kembali ke Daftar Pelanggan
          </Link>
          <h1 className="mt-2 break-words text-2xl font-bold text-ink lg:text-3xl">
            Detail Pelanggan — {customer.nama_pelanggan}
          </h1>
          <div className="mt-2">
            <Badge tone={customer.kategori === "villa" ? "green" : "blue"}>
              {categoryLabel}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setEdit(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink"
          >
            <Pencil className="h-4 w-4" aria-hidden />
            Edit Data Pelanggan
          </button>
          <button
            type="button"
            onClick={() => setDel(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-danger"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
            Hapus
          </button>
          <Link
            href="/transaksi/tambah"
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Buat Transaksi Baru
          </Link>
        </div>
      </header>

      <section className={card} aria-label="Profil pelanggan">
        <div className="flex flex-col gap-6 lg:flex-row">
          <span
            aria-hidden
            className={`grid h-20 w-20 shrink-0 place-items-center rounded-2xl text-2xl font-bold ${
              customer.kategori === "villa"
                ? "bg-ink text-white"
                : "bg-sky-100 text-ink"
            }`}
          >
            {initials(customer.nama_pelanggan)}
          </span>
          <div className="grid flex-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <Info icon={UserRound} label="Nama pelanggan">
              {customer.nama_pelanggan}
            </Info>
            <Info icon={Building2} label="Kategori">
              {categoryLabel}
            </Info>
            <Info icon={Phone} label="Nomor telepon">
              {customer.no_telepon}
            </Info>
            <Info icon={MapPin} label="Alamat">
              {customer.alamat}
            </Info>
            <Info icon={CalendarDays} label="Terdaftar">
              {formatDate(customer.created_at)}
            </Info>
          </div>
        </div>
        <div className="mt-5 rounded-xl bg-surface p-4">
          <p className={label}>Catatan</p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm text-navy-600">
            {customer.catatan || "Tidak ada catatan."}
          </p>
        </div>
      </section>

      <section
        aria-label="Jumlah transaksi"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <div className="rounded-xl bg-white p-4">
          <p className={label}>Total transaksi</p>
          <p className="mt-2 text-xl font-bold text-ink">
            {transactionState.status === "success"
              ? `${transactionState.total.toLocaleString("id-ID")} nota`
              : "—"}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4">
          <p className={label}>Tanggal terdaftar</p>
          <p className="mt-2 text-xl font-bold text-ink">
            {formatDate(customer.created_at)}
          </p>
        </div>
      </section>

      <section className={card} aria-label="Riwayat transaksi">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink">Riwayat Transaksi</h2>
            <p className="mt-1 text-sm text-navy-600">
              Nota transaksi terkait pelanggan ini.
            </p>
          </div>
          {transactionState.status === "success" && (
            <p className="text-sm text-navy-600">
              Menampilkan {transactionState.rows.length} dari{" "}
              {transactionState.total} nota
            </p>
          )}
        </div>

        {transactionState.status === "error" && (
          <div className="mt-3" role="alert">
            <p className="text-sm text-danger">{transactionState.error}</p>
            <button
              type="button"
              onClick={() => setTransactionRetry((value) => value + 1)}
              className="mt-2 text-sm font-semibold text-ink underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table
            className="w-full min-w-[560px] text-left text-sm"
            aria-busy={transactionState.status === "loading"}
          >
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>
                {["Nomor nota", "Tanggal terima", "Total item", "Total transaksi"].map(
                  (heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 font-semibold">
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {transactionState.status === "loading" && (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-navy-600">
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              )}
              {transactionState.status === "success" &&
                transactionState.rows.map((transaction) => (
                  <tr key={transaction.nomor_nota}>
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-ink">
                      {transaction.nomor_nota}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      {formatDate(transaction.tgl_terima)}
                    </td>
                    <td className="px-4 py-3.5">
                      {(Number(transaction.total_item) || 0).toLocaleString("id-ID")}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-ink">
                      {formatRupiah(transaction.total_keseluruhan)}
                    </td>
                  </tr>
                ))}
              {transactionState.status === "success" &&
                transactionState.rows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-navy-600">
                      Belum ada transaksi untuk pelanggan ini.
                    </td>
                  </tr>
                )}
            </tbody>
          </table>
        </div>
        {transactionState.status === "success" && transactionState.total > 0 && (
          <div className="mt-4 flex justify-end">
            <Pagination
              page={transactionPage}
              totalPages={transactionState.totalPages}
              onChange={setTransactionPage}
            />
          </div>
        )}
      </section>

      {edit && (
        <CustomerFormModal
          customer={customer}
          onClose={() => setEdit(false)}
          onSave={saveCustomer}
        />
      )}
      {del && (
        <DeleteCustomerModal
          customer={customer}
          onClose={() => setDel(false)}
          onConfirm={deleteCustomer}
        />
      )}
    </div>
  );
}
