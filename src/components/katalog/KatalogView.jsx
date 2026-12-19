"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Pencil,
  Plus,
  Power,
  Search,
  Save,
  TriangleAlert,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Modal from "@/components/ui/Modal";
import Pagination from "@/components/ui/Pagination";
import { apiRequest } from "@/lib/api";

const PAGE_SIZE = 10;
const fieldClass =
  "w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/15 aria-[invalid=true]:border-danger";
const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink";

function formatRupiah(value) {
  return `Rp ${(Number(value) || 0).toLocaleString("id-ID")}`;
}

function LoadingRow({ message }) {
  return (
    <tr>
      <td colSpan={5} className="px-5 py-12 text-center text-sm text-navy-600">
        {message}
      </td>
    </tr>
  );
}

function BarangFormModal({ item, onSave, onClose }) {
  const [values, setValues] = useState({
    nama_barang: item?.nama_barang ?? "",
    harga_normal: String(item?.harga_normal ?? ""),
    harga_spotting: String(item?.harga_spotting ?? ""),
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function setField(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setSubmitError("");
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    const nama_barang = values.nama_barang.trim();
    const harga_normal = Number(values.harga_normal);
    const harga_spotting = Number(values.harga_spotting);

    if (!nama_barang) {
      nextErrors.nama_barang = "Nama barang wajib diisi.";
    } else if (nama_barang.length > 150) {
      nextErrors.nama_barang = "Nama barang maksimal 150 karakter.";
    }

    if (
      values.harga_normal.trim() === "" ||
      !Number.isSafeInteger(harga_normal) ||
      harga_normal < 0
    ) {
      nextErrors.harga_normal = "Harga normal harus bilangan bulat nonnegatif.";
    }

    if (
      values.harga_spotting.trim() === "" ||
      !Number.isSafeInteger(harga_spotting) ||
      harga_spotting < 0
    ) {
      nextErrors.harga_spotting =
        "Harga spotting harus bilangan bulat nonnegatif.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    setSubmitError("");
    try {
      await onSave({ nama_barang, harga_normal, harga_spotting });
    } catch (error) {
      setSubmitError(error.message || "Gagal menyimpan barang.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      title={item ? "Edit Barang" : "Tambah Barang"}
      description="Atur nama barang serta harga normal dan spotting."
      icon={!item && <Plus className="mb-2 h-5 w-5 text-ink" aria-hidden />}
      onClose={submitting ? () => {} : onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            form="barang-form"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {item ? (
              <Save className="h-4 w-4" aria-hidden />
            ) : (
              <Check className="h-4 w-4" aria-hidden />
            )}
            {submitting ? "Menyimpan..." : item ? "Simpan Perubahan" : "Simpan Barang"}
          </button>
        </>
      }
    >
      <form
        id="barang-form"
        onSubmit={submit}
        noValidate
        className="space-y-4"
      >
        <div>
          <label htmlFor="nama_barang" className={labelClass}>
            Nama barang *
          </label>
          <input
            id="nama_barang"
            maxLength={150}
            value={values.nama_barang}
            onChange={(event) => setField("nama_barang", event.target.value)}
            aria-invalid={Boolean(errors.nama_barang)}
            className={fieldClass}
            placeholder="Nama barang"
          />
          {errors.nama_barang && (
            <p className="mt-1 text-xs text-danger">{errors.nama_barang}</p>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="harga_normal" className={labelClass}>
              Harga normal (Rp) *
            </label>
            <input
              id="harga_normal"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={values.harga_normal}
              onChange={(event) => setField("harga_normal", event.target.value)}
              aria-invalid={Boolean(errors.harga_normal)}
              className={fieldClass}
            />
            {errors.harga_normal && (
              <p className="mt-1 text-xs text-danger">{errors.harga_normal}</p>
            )}
          </div>
          <div>
            <label htmlFor="harga_spotting" className={labelClass}>
              Harga spotting (Rp) *
            </label>
            <input
              id="harga_spotting"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={values.harga_spotting}
              onChange={(event) =>
                setField("harga_spotting", event.target.value)
              }
              aria-invalid={Boolean(errors.harga_spotting)}
              className={fieldClass}
            />
            {errors.harga_spotting && (
              <p className="mt-1 text-xs text-danger">
                {errors.harga_spotting}
              </p>
            )}
          </div>
        </div>
        {submitError && (
          <p role="alert" className="text-sm text-danger">
            {submitError}
          </p>
        )}
      </form>
    </Modal>
  );
}

function BarangStatusModal({ item, onConfirm, onClose }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const activating = !item.is_active;

  async function confirm() {
    setSaving(true);
    setError("");
    try {
      await onConfirm();
    } catch (requestError) {
      setError(requestError.message || "Gagal mengubah status barang.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      width="max-w-md"
      title={activating ? "Aktifkan Barang" : "Nonaktifkan Barang"}
      description={
        activating
          ? "Barang aktif dapat dipilih untuk transaksi baru."
          : "Barang nonaktif tidak dapat dipilih untuk transaksi baru."
      }
      icon={
        <span
          className={`mb-3 grid h-12 w-12 place-items-center rounded-full ${
            activating ? "bg-mint-soft text-ink" : "bg-red-100 text-danger"
          }`}
        >
          <TriangleAlert className="h-6 w-6" aria-hidden />
        </span>
      }
      onClose={saving ? () => {} : onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg border border-line bg-white px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={saving}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
              activating ? "bg-ink" : "bg-danger"
            }`}
          >
            <Power className="h-4 w-4" aria-hidden />
            {saving
              ? "Menyimpan..."
              : activating
                ? "Ya, Aktifkan"
                : "Ya, Nonaktifkan"}
          </button>
        </>
      }
    >
      <div className="rounded-xl bg-surface p-4 text-sm">
        <p className="font-semibold text-ink">{item.nama_barang}</p>
        <p className="mt-1 text-navy-600">
          Harga normal: {formatRupiah(item.harga_normal)}
        </p>
        <p className="mt-1 text-navy-600">
          Harga spotting: {formatRupiah(item.harga_spotting)}
        </p>
      </div>
      <p className="mt-3 text-sm text-navy-600">
        Barang tidak dihapus dari database; rincian transaksi yang sudah ada
        tetap tersimpan.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </Modal>
  );
}

export default function KatalogView() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [summaryReload, setSummaryReload] = useState(0);
  const [list, setList] = useState({
    state: "loading",
    rows: [],
    total: 0,
    totalPages: 1,
    error: "",
  });
  const [summary, setSummary] = useState({
    state: "loading",
    counts: null,
    error: "",
  });
  const [formItem, setFormItem] = useState(null);
  const [newForm, setNewForm] = useState(false);
  const [statusItem, setStatusItem] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        status: statusFilter,
      });
      if (query.trim()) params.set("q", query.trim());

      try {
        const result = await apiRequest(`/api/barang?${params}`, {
          signal: controller.signal,
        });
        if (!Array.isArray(result.data)) {
          throw new Error("Format data barang dari server tidak valid.");
        }
        if (active) {
          setList({
            state: "success",
            rows: result.data,
            total: result.total,
            totalPages: Math.max(1, result.total_pages),
            error: "",
          });
        }
      } catch (error) {
        if (active && error.name !== "AbortError") {
          setList({
            state: "error",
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
  }, [page, query, reload, statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const count = (status) =>
      apiRequest(`/api/barang?status=${status}&page=1&limit=1`, {
        signal: controller.signal,
      });

    Promise.all([count("all"), count("active"), count("inactive")])
      .then(([all, activeItems, inactiveItems]) => {
        if (active) {
          setSummary({
            state: "success",
            counts: {
              total: all.total,
              active: activeItems.total,
              inactive: inactiveItems.total,
            },
            error: "",
          });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setSummary({ state: "error", counts: null, error: error.message });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [summaryReload]);

  function reloadList() {
    setList((current) => ({ ...current, state: "loading", error: "" }));
    setReload((value) => value + 1);
  }

  function retrySummary() {
    setSummary({ state: "loading", counts: null, error: "" });
    setSummaryReload((value) => value + 1);
  }

  async function saveBarang(payload) {
    const method = formItem ? "PUT" : "POST";
    const path = formItem
      ? `/api/barang/${encodeURIComponent(formItem.id_barang)}`
      : "/api/barang";
    await apiRequest(path, { method, body: payload });

    setFormItem(null);
    setNewForm(false);
    if (method === "POST") {
      setQuery("");
      setStatusFilter("all");
      setPage(1);
    }
    reloadList();
    retrySummary();
  }

  async function changeBarangStatus() {
    const item = statusItem;
    await apiRequest(`/api/barang/${encodeURIComponent(item.id_barang)}`, {
      method: "PATCH",
      body: { is_active: !item.is_active },
    });

    setStatusItem(null);
    if (
      statusFilter !== "all" &&
      list.rows.length === 1 &&
      page > 1
    ) {
      setPage((current) => current - 1);
    }
    reloadList();
    retrySummary();
  }

  const start = list.total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const end = start + list.rows.length - 1;
  const formOpen = newForm || Boolean(formItem);

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Master data · Tarif barang
          </p>
          <h1 className="text-2xl font-bold text-ink lg:text-3xl">
            Katalog Barang
          </h1>
          <p className="mt-1 max-w-xl text-sm text-navy-600">
            Kelola barang, harga normal, harga spotting, dan ketersediaannya
            untuk transaksi baru.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewForm(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Tambah Barang
        </button>
      </header>

      {summary.state === "error" && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-danger">
          Gagal memuat ringkasan barang: {summary.error}{" "}
          <button
            type="button"
            onClick={retrySummary}
            className="font-semibold underline"
          >
            Coba lagi
          </button>
        </p>
      )}

      <section
        aria-label="Ringkasan barang"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {[
          ["Total barang", summary.counts?.total],
          ["Barang aktif", summary.counts?.active],
          ["Barang nonaktif", summary.counts?.inactive],
        ].map(([label, count]) => (
          <div key={label} className="rounded-xl bg-white p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-navy-600">
              {label}
            </p>
            <p className="mt-2 text-2xl font-bold text-ink">
              {count === undefined ? "—" : count.toLocaleString("id-ID")}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl bg-white">
        <div className="space-y-4 p-4 lg:p-5">
          <div className="grid gap-3 lg:grid-cols-[1fr_16rem]">
            <label className="relative block">
              <span className="sr-only">Cari nama barang</span>
              <Search
                className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
                aria-hidden
              />
              <input
                value={query}
                onChange={(event) => {
                  setList((current) => ({
                    ...current,
                    state: "loading",
                    error: "",
                  }));
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama barang"
                className="w-full rounded-xl bg-surface py-3 pl-11 pr-4 text-sm outline-none focus:ring-2 focus:ring-ink/15"
              />
            </label>
            <select
              aria-label="Filter status barang"
              value={statusFilter}
              onChange={(event) => {
                setList((current) => ({
                  ...current,
                  state: "loading",
                  error: "",
                }));
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl bg-surface px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ink/15"
            >
              <option value="all">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {list.state === "success" && (
            <p className="text-sm text-navy-600">
              Menampilkan {list.rows.length} dari {list.total} barang
            </p>
          )}
          {list.state === "error" && (
            <p role="alert" className="text-sm text-danger">
              Gagal memuat barang: {list.error}{" "}
              <button
                type="button"
                onClick={reloadList}
                className="font-semibold underline"
              >
                Coba lagi
              </button>
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[700px] text-left text-sm"
            aria-busy={list.state === "loading"}
          >
            <thead className="bg-surface text-xs uppercase tracking-wide text-navy-600">
              <tr>
                {[
                  "Nama barang",
                  "Harga normal",
                  "Harga spotting",
                  "Status",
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
              {list.state === "loading" ? (
                <LoadingRow message="Memuat barang..." />
              ) : list.state === "error" ? (
                <LoadingRow message="Data barang belum dapat ditampilkan." />
              ) : (
                list.rows.map((item) => (
                  <tr
                    key={item.id_barang}
                    className="odd:bg-white even:bg-surface/40"
                  >
                    <td className="px-5 py-4 font-semibold text-ink">
                      {item.nama_barang}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-navy-600">
                      {formatRupiah(item.harga_normal)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-navy-600">
                      {formatRupiah(item.harga_spotting)}
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={item.is_active ? "green" : "gray"}>
                        {item.is_active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-1 text-navy-600">
                        <button
                          type="button"
                          aria-label={`Edit ${item.nama_barang}`}
                          onClick={() => setFormItem(item)}
                          className="rounded-lg p-2 hover:bg-surface"
                        >
                          <Pencil className="h-[18px] w-[18px]" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label={`${item.is_active ? "Nonaktifkan" : "Aktifkan"} ${item.nama_barang}`}
                          onClick={() => setStatusItem(item)}
                          className={`rounded-lg p-2 ${
                            item.is_active
                              ? "hover:bg-red-50 hover:text-danger"
                              : "hover:bg-surface hover:text-ink"
                          }`}
                        >
                          <Power className="h-[18px] w-[18px]" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
              {list.state === "success" && list.rows.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-12 text-center text-navy-600"
                  >
                    Tidak ada barang yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-navy-600">
            {list.state === "success" ? (
              <>
                Menampilkan <b>{start}-{Math.max(start, end)}</b> dari{" "}
                <b>{list.total}</b> barang
              </>
            ) : (
              "Data barang belum tersedia."
            )}
          </p>
          <Pagination
            page={page}
            totalPages={list.totalPages}
            onChange={(nextPage) => {
              setList((current) => ({
                ...current,
                state: "loading",
                error: "",
              }));
              setPage(nextPage);
            }}
          />
        </footer>
      </section>

      {formOpen && (
        <BarangFormModal
          item={formItem}
          onSave={saveBarang}
          onClose={() => {
            setFormItem(null);
            setNewForm(false);
          }}
        />
      )}
      {statusItem && (
        <BarangStatusModal
          item={statusItem}
          onConfirm={changeBarangStatus}
          onClose={() => setStatusItem(null)}
        />
      )}
    </div>
  );
}
