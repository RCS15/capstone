"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Camera,
  CheckCircle2,
  FileImage,
  Loader2,
  MapPin,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { apiRequest, apiRequestAll } from "@/lib/api";

const card =
  "rounded-xl border border-[#e3e9f4] bg-white shadow-[0_2px_8px_rgba(15,39,71,0.04)]";
const label = "mb-1.5 block text-xs font-semibold text-navy-600";
const field =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/15";

const OCR_CATALOG_ALIASES = {
  "sheet single": ["sheet single", "sheet s", "sheet"],
  "sheet double": ["sheet double", "sheet d", "sheet b"],
  "pillow case kecil": ["pillow cases s", "pillow case s", "pillow case kecil"],
  "pillow case besar": ["pillow cases b", "pillow case b", "pillow case besar"],
  "bath mat": ["bath mat s", "bath mat b", "bath mat"],
  "bed pad single": ["bed pad s", "bad pad s", "bed pad single"],
  "bed pad besar": ["bad pad b", "bed pad b", "bed pad besar"],
  "duvet cover single": ["duve cover s", "duvet cover s", "duvet cover single"],
  "duvet cover double": ["duve cover d", "duvet cover d", "duvet cover double"],
  "bed runner": ["bed runer", "bed runner"],
  "cushion pillow": ["cossion pillow", "cushion pillow"],
};

function baliToday() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Makassar",
  }).format(new Date());
}

function formatRupiah(value) {
  return `Rp ${(Number(value) || 0).toLocaleString("id-ID")}`;
}

function getCategoryLabel(category) {
  return category === "villa" ? "Villa" : "Spa";
}

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findMatchingGood(rawItem, goods) {
  const candidates = [];
  const primaryName = normalizeText(
    rawItem.nama_barang || rawItem.nama_item || rawItem.item
  );
  const originalText = normalizeText(rawItem.teks_asli);

  if (primaryName) {
    candidates.push(primaryName);
    if (OCR_CATALOG_ALIASES[primaryName]) {
      candidates.push(...OCR_CATALOG_ALIASES[primaryName]);
    }
  }
  if (originalText && !candidates.includes(originalText)) {
    candidates.push(originalText);
    if (OCR_CATALOG_ALIASES[originalText]) {
      candidates.push(...OCR_CATALOG_ALIASES[originalText]);
    }
  }

  if (!candidates.length) return null;

  // 1. Prioritaskan exact match sesuai urutan kandidat & alias
  for (const candidate of candidates) {
    const exact = goods.find(
      (good) => normalizeText(good.nama_barang) === candidate
    );
    if (exact) return exact;
  }

  // 2. Partial match aman (hindari mencocokkan varian "sheet double" ke "sheet")
  const blockedPartial = new Set(["sheet"]);
  for (const candidate of candidates) {
    if (blockedPartial.has(candidate)) continue;
    const partial = goods.find((good) => {
      const goodName = normalizeText(good.nama_barang);
      if (blockedPartial.has(goodName)) return false;
      return goodName.includes(candidate) || candidate.includes(goodName);
    });
    if (partial) return partial;
  }

  return null;
}

export default function AddTransactionView() {
  const router = useRouter();
  const [retry, setRetry] = useState(0);
  const [options, setOptions] = useState({
    status: "loading",
    customers: [],
    goods: [],
    error: "",
  });
  const [customerId, setCustomerId] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [receiveDate, setReceiveDate] = useState(baliToday);
  const [deliveryDate, setDeliveryDate] = useState(baliToday);
  const [inputMode, setInputMode] = useState("manual");
  const [scanFile, setScanFile] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [selectedBarang, setSelectedBarang] = useState("");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    Promise.all([
      apiRequestAll("/api/pelanggan?limit=100", {
        signal: controller.signal,
      }),
      apiRequestAll("/api/barang?status=active&limit=100", {
        signal: controller.signal,
      }),
    ])
      .then(([customers, goods]) => {
        if (active) {
          setOptions({
            status: "success",
            customers,
            goods,
            error: "",
          });
        }
      })
      .catch((loadError) => {
        if (active && loadError.name !== "AbortError") {
          setOptions({
            status: "error",
            customers: [],
            goods: [],
            error: loadError.message,
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [retry]);

  const availableGoods = useMemo(
    () =>
      options.goods.filter(
        (barang) => !items.some((item) => item.id_barang === barang.id_barang)
      ),
    [items, options.goods]
  );
  const filteredCustomers = useMemo(() => {
    const query = customerSearch.trim().toLocaleLowerCase("id-ID");
    return query
      ? options.customers.filter((customer) =>
          customer.nama_pelanggan.toLocaleLowerCase("id-ID").includes(query)
        )
      : options.customers;
  }, [customerSearch, options.customers]);
  const selectedCustomer = options.customers.find(
    (customer) => customer.id_pelanggan === customerId
  );
  const itemCount = items.reduce(
    (total, item) => total + item.jumlah_reguler + item.jumlah_spotting,
    0
  );
  const estimatedTotal = items.reduce(
    (total, item) =>
      total +
      item.jumlah_reguler * Number(item.harga_normal) +
      item.jumlah_spotting * Number(item.harga_spotting),
    0
  );

  function addItem() {
    const barang = availableGoods.find(
      (item) => item.id_barang === selectedBarang
    );
    if (!barang) {
      setError("Pilih barang yang belum ada di daftar.");
      return;
    }

    setItems((current) => [
      ...current,
      {
        id_barang: barang.id_barang,
        nama_barang: barang.nama_barang,
        harga_normal: Number(barang.harga_normal),
        harga_spotting: Number(barang.harga_spotting),
        jumlah_reguler: 1,
        jumlah_spotting: 0,
      },
    ]);
    setSelectedBarang("");
    setError("");
    setSuccess("");
  }

  function changeQuantity(idBarang, fieldName, value) {
    const quantity = value === "" ? 0 : Number(value);
    if (!Number.isSafeInteger(quantity) || quantity < 0) return;

    setItems((current) =>
      current.map((item) =>
        item.id_barang === idBarang
          ? { ...item, [fieldName]: quantity }
          : item
      )
    );
    setError("");
    setSuccess("");
  }

  function chooseScanImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Pilih file gambar nota.");
      return;
    }

    setScanFile({
      file,
      preview: URL.createObjectURL(file),
    });
    setScanResult(null);
    setError("");
    setSuccess("");
  }

  async function processScanNota() {
    if (!scanFile?.file) {
      setError("Unggah atau foto nota fisik terlebih dahulu.");
      return;
    }

    setScanning(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();
      formData.append("file", scanFile.file);

      const response = await fetch("/api/ai/scan-nota", {
        method: "POST",
        body: formData,
      });
      const rawResponse = await response.json();

      if (!response.ok) {
        throw new Error(rawResponse?.message || "Gagal memindai nota.");
      }

      const data = rawResponse?.data || rawResponse;
      const engineUsed =
        rawResponse?.ocr_engine || data?.status_ocr || "AI OCR";

      // 1. Cocokkan nama pelanggan dari OCR ke master pelanggan
      if (data.nama_pelanggan) {
        const targetCust = normalizeText(data.nama_pelanggan);
        const matchedCust = options.customers.find((cust) => {
          const cand = normalizeText(cust.nama_pelanggan);
          return (
            cand === targetCust ||
            cand.includes(targetCust) ||
            targetCust.includes(cand)
          );
        });
        if (matchedCust) {
          setCustomerId(matchedCust.id_pelanggan);
          setCustomerSearch("");
        } else {
          setCustomerSearch(data.nama_pelanggan);
        }
      }

      // 2. Cocokkan tanggal terima & tanggal kirim jika format YYYY-MM-DD valid
      const parsedTerima = data.tgl_terima || data.tanggal;
      if (
        typeof parsedTerima === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsedTerima)
      ) {
        setReceiveDate(parsedTerima);
        if (deliveryDate < parsedTerima) {
          setDeliveryDate(parsedTerima);
        }
      }

      if (
        typeof data.tgl_kirim === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(data.tgl_kirim)
      ) {
        setDeliveryDate(data.tgl_kirim);
      }

      // 3. Petakan daftar item OCR ke katalog barang aktif
      const ocrItems = Array.isArray(data.items) ? data.items : [];
      const mappedMap = new Map();
      const unmatchedItems = [];

      for (const rawItem of ocrItems) {
        const labelItem =
          rawItem.teks_asli ||
          rawItem.nama_barang ||
          rawItem.nama_item ||
          rawItem.item;
        if (!labelItem) continue;

        const layananText = normalizeText(
          rawItem.jenis_layanan || rawItem.layanan || ""
        );
        const isSpottingOnly = layananText.includes("spot");
        const fallbackQty = Number(rawItem.qty ?? rawItem.jumlah ?? 0) || 0;
        const regQty =
          rawItem.jumlah_reguler !== undefined
            ? Number(rawItem.jumlah_reguler) || 0
            : isSpottingOnly
            ? 0
            : fallbackQty;
        const spotQty =
          rawItem.jumlah_spotting !== undefined
            ? Number(rawItem.jumlah_spotting) || 0
            : isSpottingOnly
            ? fallbackQty
            : 0;

        const matchedGood = findMatchingGood(rawItem, options.goods);
        if (!matchedGood) {
          unmatchedItems.push(
            `${labelItem} (${regQty + spotQty || 1} pcs)`
          );
          continue;
        }

        const existing = mappedMap.get(matchedGood.id_barang);
        if (existing) {
          existing.jumlah_reguler += regQty;
          existing.jumlah_spotting += spotQty;
        } else {
          mappedMap.set(matchedGood.id_barang, {
            id_barang: matchedGood.id_barang,
            nama_barang: matchedGood.nama_barang,
            harga_normal: Number(matchedGood.harga_normal),
            harga_spotting: Number(matchedGood.harga_spotting),
            jumlah_reguler: regQty > 0 || spotQty > 0 ? regQty : 1,
            jumlah_spotting: spotQty,
          });
        }
      }

      setScanResult({
        ...data,
        ocr_engine: engineUsed,
        unmatchedItems,
      });

      if (mappedMap.size > 0) {
        setItems(Array.from(mappedMap.values()));
      }

      setSuccess(
        `Nota berhasil dipindai (${engineUsed}). Periksa hasil isian di bawah sebelum menyimpan transaksi.`
      );
    } catch (scanError) {
      setError(scanError.message || "Terjadi kesalahan saat memindai nota.");
    } finally {
      setScanning(false);
    }
  }

  useEffect(
    () => () => {
      if (scanFile?.preview) URL.revokeObjectURL(scanFile.preview);
    },
    [scanFile]
  );

  function resetForm() {
    const today = baliToday();
    setCustomerId("");
    setCustomerSearch("");
    setReceiveDate(today);
    setDeliveryDate(today);
    setInputMode("manual");
    setScanFile(null);
    setScanResult(null);
    setSelectedBarang("");
    setItems([]);
    setError("");
    setSuccess("");
  }

  async function saveTransaction(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!customerId) {
      setError("Pilih pelanggan terlebih dahulu.");
      return;
    }
    if (!receiveDate || !deliveryDate || deliveryDate < receiveDate) {
      setError("Tanggal kirim tidak boleh sebelum tanggal terima.");
      return;
    }
    if (!items.length) {
      setError("Tambahkan minimal satu barang.");
      return;
    }
    if (
      items.some(
        (item) => item.jumlah_reguler + item.jumlah_spotting <= 0
      )
    ) {
      setError(
        "Jumlah reguler atau spotting setiap barang harus lebih dari nol."
      );
      return;
    }

    setSaving(true);
    try {
      const result = await apiRequest("/api/transaksi", {
        method: "POST",
        body: {
          id_pelanggan: customerId,
          tgl_terima: receiveDate,
          tgl_kirim: deliveryDate,
          detail: items.map((item) => ({
            id_barang: item.id_barang,
            jumlah_reguler: item.jumlah_reguler,
            jumlah_spotting: item.jumlah_spotting,
          })),
        },
      });
      setSuccess(result.message || "Transaksi berhasil dibuat.");
      setItems([]);
      setCustomerId("");
      setCustomerSearch("");
      setSelectedBarang("");
      setInputMode("manual");
      setScanFile(null);
      setScanResult(null);
      router.refresh();
    } catch (saveError) {
      setError(saveError.message || "Gagal menyimpan transaksi.");
    } finally {
      setSaving(false);
    }
  }

  if (options.status === "loading") {
    return (
      <div className="p-8 text-sm text-navy-600" role="status">
        Memuat daftar pelanggan dan barang...
      </div>
    );
  }

  if (options.status === "error") {
    return (
      <div className="m-4 rounded-xl bg-white p-5" role="alert">
        <h1 className="text-xl font-bold text-ink">
          Data transaksi tidak dapat dimuat
        </h1>
        <p className="mt-2 text-sm text-danger">{options.error}</p>
        <button
          type="button"
          onClick={() => {
            setOptions({
              status: "loading",
              customers: [],
              goods: [],
              error: "",
            });
            setRetry((value) => value + 1);
          }}
          className="mt-3 text-sm font-semibold text-ink underline"
        >
          Muat ulang halaman
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={saveTransaction}
      className="space-y-4 bg-[#f0f3ff] p-3 lg:p-5"
    >
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Link
            href="/transaksi"
            className="text-xs font-medium text-navy-600 hover:text-ink"
          >
            Operasional <span className="text-navy-400">/</span> Data Transaksi
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-[#123d55] lg:text-3xl">
            Tambah Transaksi Laundry Baru
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-navy-600">
            Input nota secara manual atau pindai foto nota fisik secara otomatis
            menggunakan AI OCR.
          </p>
        </div>
        <div
          role="group"
          aria-label="Metode input transaksi"
          className="inline-flex w-fit rounded-xl bg-white p-1 shadow-sm"
        >
          {[
            ["manual", "Input Manual"],
            ["scan", "Scan Nota (AI)"],
          ].map(([mode, title]) => (
            <button
              key={mode}
              type="button"
              aria-pressed={inputMode === mode}
              onClick={() => setInputMode(mode)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                inputMode === mode
                  ? "bg-[#083e56] text-white"
                  : "text-navy-600 hover:bg-surface"
              }`}
            >
              {mode === "scan" && (
                <Sparkles className="mr-1 inline h-3.5 w-3.5" aria-hidden />
              )}
              {title}
              {mode === "scan" && (
                <span className="ml-1.5 rounded-full bg-emerald-400/20 px-1.5 py-0.5 text-[9px] text-emerald-200">
                  AI Aktif
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-mint-soft px-4 py-3 text-sm font-medium text-ink"
        >
          {success}{" "}
          <Link href="/transaksi" className="underline">
            Lihat daftar transaksi
          </Link>
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,0.8fr)]">
        <div className="space-y-4">
          {inputMode === "scan" && (
            <section
              className={`${card} p-4 lg:p-5`}
              aria-label="Scan nota fisik"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-bold text-[#123d55]">
                    <FileImage className="h-4 w-4 text-[#087a83]" aria-hidden />
                    Pindai Bon / Nota Fisik (AI OCR)
                  </h2>
                  <p className="mt-1 text-xs text-navy-600">
                    Unggah foto nota yang jelas dan terang, lalu klik Pindai Nota
                    dengan AI.
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                  AI Terhubung
                </span>
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(220px,0.8fr)]">
                <div className="grid min-h-56 place-items-center overflow-hidden rounded-xl border border-dashed border-[#cbd6eb] bg-[#f0f3ff] p-4">
                  {scanFile ? (
                    <div className="w-full">
                      <Image
                        src={scanFile.preview}
                        alt="Pratinjau foto nota"
                        width={720}
                        height={480}
                        unoptimized
                        className="mx-auto max-h-64 w-full object-contain"
                      />
                      <p className="mt-2 truncate text-center text-xs text-navy-600">
                        {scanFile.file.name}
                      </p>
                    </div>
                  ) : (
                    <div className="text-center">
                      <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-[#087a83] shadow-sm">
                        <Camera className="h-6 w-6" aria-hidden />
                      </span>
                      <p className="mt-3 font-semibold text-[#123d55]">
                        Unggah foto nota fisik
                      </p>
                      <p className="mt-1 text-xs text-navy-600">
                        Format gambar JPG, PNG, atau WEBP.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-center gap-2">
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-[#123d55] hover:bg-surface">
                    <Upload className="h-4 w-4" aria-hidden />
                    Unggah Foto Nota
                    <input
                      type="file"
                      accept="image/*"
                      onChange={chooseScanImage}
                      className="sr-only"
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-[#123d55] hover:bg-surface">
                    <Camera className="h-4 w-4" aria-hidden />
                    Buka Kamera Langsung
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={chooseScanImage}
                      className="sr-only"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={processScanNota}
                    disabled={!scanFile || scanning}
                    className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#087a83] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#06636a] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {scanning ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        Memindai Nota...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" aria-hidden />
                        Pindai Nota dengan AI
                      </>
                    )}
                  </button>

                  {scanFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setScanFile(null);
                        setScanResult(null);
                      }}
                      className="text-xs font-medium text-navy-600 underline"
                    >
                      Hapus foto
                    </button>
                  )}
                </div>
              </div>

              {scanResult && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-bold text-[#123d55]">
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600"
                        aria-hidden
                      />
                      Hasil Ekstraksi AI OCR ({scanResult.ocr_engine || "Berhasil"})
                    </p>
                    {scanResult.nomor_nota && (
                      <span className="rounded bg-white px-2 py-0.5 font-mono font-semibold text-ink">
                        No. Nota: {scanResult.nomor_nota}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3 text-navy-600">
                    <div>
                      <span className="text-[11px]">Pelanggan Terbaca:</span>
                      <p className="font-semibold text-ink">
                        {scanResult.nama_pelanggan || "-"}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px]">Tanggal Terima:</span>
                      <p className="font-semibold text-ink">
                        {scanResult.tgl_terima || scanResult.tanggal || "-"}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px]">Total Terbaca OCR:</span>
                      <p className="font-semibold text-ink">
                        {formatRupiah(
                          scanResult.total_keseluruhan ?? scanResult.total_harga
                        )}
                      </p>
                    </div>
                  </div>
                  {Array.isArray(scanResult.items) && scanResult.items.length > 0 && (
                    <p className="mt-2 text-[11px] text-navy-600">
                      Item terbaca:{" "}
                      <span className="font-medium text-ink">
                        {scanResult.items
                          .map(
                            (it) =>
                              `${it.nama_barang || it.nama_item} (${
                                (it.jumlah_reguler || 0) +
                                (it.jumlah_spotting || 0) ||
                                it.qty ||
                                1
                              } pcs)`
                          )
                          .join(", ")}
                      </span>
                    </p>
                  )}
                  {Array.isArray(scanResult.unmatchedItems) &&
                    scanResult.unmatchedItems.length > 0 && (
                      <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] font-medium text-amber-800">
                        <AlertCircle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600"
                          aria-hidden
                        />
                        <span>
                          Belum terdaftar di katalog aktif database:{" "}
                          <strong>{scanResult.unmatchedItems.join(", ")}</strong>
                        </span>
                      </p>
                    )}
                </div>
              )}
            </section>
          )}

          <section
            className={`${card} overflow-hidden`}
            aria-label="Daftar item cucian"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 lg:px-5">
              <div>
                <h2 className="font-bold text-[#123d55]">Daftar Item Cucian</h2>
                <p className="mt-1 text-xs text-navy-600">
                  Tarif berasal dari katalog barang aktif.
                </p>
              </div>
              <span className="rounded-full bg-[#f0f3ff] px-2.5 py-1 text-xs font-semibold text-navy-600">
                {items.length} item terdaftar
              </span>
            </div>

            <div className="flex flex-col gap-2 px-4 pb-4 sm:flex-row lg:px-5">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Pilih barang aktif</span>
                <select
                  aria-label="Pilih barang aktif"
                  value={selectedBarang}
                  onChange={(event) => setSelectedBarang(event.target.value)}
                  className={field}
                >
                  <option value="">Pilih barang dari katalog</option>
                  {availableGoods.map((barang) => (
                    <option key={barang.id_barang} value={barang.id_barang}>
                      {barang.nama_barang}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={addItem}
                disabled={!availableGoods.length}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#083e56] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Plus className="h-4 w-4" aria-hidden />
                Tambah Item Manual
              </button>
            </div>

            {!options.goods.length && (
              <p className="mx-4 mb-4 rounded-lg bg-[#f0f3ff] p-3 text-sm text-navy-600 lg:mx-5">
                Belum ada barang aktif.{" "}
                <Link href="/katalog" className="font-semibold underline">
                  Buka katalog barang
                </Link>
              </p>
            )}
            {options.goods.length > 0 && !availableGoods.length && (
              <p className="mx-4 mb-4 text-xs text-navy-600 lg:mx-5">
                Semua barang aktif sudah ditambahkan.
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-[#f2f4ff] text-[10px] uppercase tracking-wide text-navy-600">
                  <tr>
                    {[
                      "#",
                      "Nama item / layanan",
                      "Jumlah reguler",
                      "Jumlah spotting",
                      "Tarif satuan",
                      "Subtotal",
                      "Aksi",
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-3 py-3 font-semibold"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((item, index) => (
                    <tr key={item.id_barang}>
                      <td className="px-3 py-3 text-xs text-navy-600">
                        {String(index + 1).padStart(2, "0")}
                      </td>
                      <td className="px-3 py-3 font-semibold text-[#123d55]">
                        {item.nama_barang}
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          aria-label={`Jumlah reguler ${item.nama_barang}`}
                          value={item.jumlah_reguler}
                          onChange={(event) =>
                            changeQuantity(
                              item.id_barang,
                              "jumlah_reguler",
                              event.target.value
                            )
                          }
                          className={`${field} w-24 text-center`}
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min={0}
                          step={1}
                          aria-label={`Jumlah spotting ${item.nama_barang}`}
                          value={item.jumlah_spotting}
                          onChange={(event) =>
                            changeQuantity(
                              item.id_barang,
                              "jumlah_spotting",
                              event.target.value
                            )
                          }
                          className={`${field} w-24 text-center`}
                        />
                      </td>
                      <td className="w-36 whitespace-nowrap px-2 py-2 text-[11px]">
                        <div className="grid gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-navy-400">
                              Reg.
                            </span>
                            <span className="font-medium text-navy-600">
                              {formatRupiah(item.harga_normal)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] text-navy-400">
                              Spot.
                            </span>
                            <span className="font-medium text-navy-600">
                              {formatRupiah(item.harga_spotting)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-semibold text-[#123d55]">
                        {formatRupiah(
                          item.jumlah_reguler * item.harga_normal +
                            item.jumlah_spotting * item.harga_spotting
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          aria-label={`Hapus ${item.nama_barang}`}
                          onClick={() => {
                            setItems((current) =>
                              current.filter(
                                (currentItem) =>
                                  currentItem.id_barang !== item.id_barang
                              )
                            );
                            setSuccess("");
                          }}
                          className="rounded-lg p-2 text-navy-600 hover:bg-red-50 hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!items.length && (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <Package
                          className="mx-auto h-8 w-8 text-navy-400"
                          aria-hidden
                        />
                        <p className="mt-2 font-semibold text-[#123d55]">
                          Belum ada item layanan yang ditambahkan
                        </p>
                        <p className="mt-1 text-xs text-navy-600">
                          Pilih barang dari katalog atau gunakan Scan Nota (AI).
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-line px-4 py-3 text-xs text-navy-600 lg:px-5">
              Periksa jumlah dan tarif katalog sebelum menyimpan transaksi.
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className={`${card} p-4 lg:p-5`} aria-label="Profil pelanggan">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#087a83]" aria-hidden />
              <h2 className="font-bold text-[#123d55]">Profil Pelanggan</h2>
            </div>
            <label className="relative mt-3 block">
              <span className="sr-only">Cari nama pelanggan</span>
              <Search
                className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
                aria-hidden
              />
              <input
                type="search"
                value={customerSearch}
                onChange={(event) => setCustomerSearch(event.target.value)}
                placeholder="Cari villa, spa, atau pelanggan"
                className="w-full rounded-lg border border-line bg-[#f0f3ff] py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ink/15"
              />
            </label>
            <label htmlFor="pelanggan" className={`${label} mt-3`}>
              Pilih pelanggan *
            </label>
            <select
              id="pelanggan"
              required
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value);
                setError("");
              }}
              className={field}
            >
              <option value="">Pilih pelanggan</option>
              {filteredCustomers.map((customer) => (
                <option
                  key={customer.id_pelanggan}
                  value={customer.id_pelanggan}
                >
                  {customer.nama_pelanggan} —{" "}
                  {getCategoryLabel(customer.kategori)}
                </option>
              ))}
            </select>
            {!options.customers.length && (
              <p className="mt-2 text-xs text-navy-600">
                Belum ada pelanggan.{" "}
                <Link href="/pelanggan" className="font-semibold underline">
                  Buka data pelanggan
                </Link>
              </p>
            )}
            {!!options.customers.length && !filteredCustomers.length && (
              <p className="mt-2 text-xs text-navy-600">
                Tidak ada pelanggan yang cocok dengan pencarian.
              </p>
            )}
            {selectedCustomer && (
              <div className="mt-3 rounded-lg bg-[#f0f3ff] p-3">
                <p className="text-sm font-bold text-[#123d55]">
                  {selectedCustomer.nama_pelanggan}
                </p>
                <p className="mt-1 text-xs font-medium text-[#087a83]">
                  {getCategoryLabel(selectedCustomer.kategori)}
                </p>
                {selectedCustomer.alamat && (
                  <p className="mt-2 flex items-start gap-1.5 text-xs text-navy-600">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                    {selectedCustomer.alamat}
                  </p>
                )}
                {selectedCustomer.no_telepon && (
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-navy-600">
                    <Phone className="h-3.5 w-3.5" aria-hidden />
                    {selectedCustomer.no_telepon}
                  </p>
                )}
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
              <div>
                <label htmlFor="tgl-terima" className={label}>
                  Tanggal &amp; waktu terima *
                </label>
                <input
                  id="tgl-terima"
                  required
                  type="date"
                  value={receiveDate}
                  max={deliveryDate || undefined}
                  onChange={(event) => {
                    setReceiveDate(event.target.value);
                    setError("");
                  }}
                  className={field}
                />
              </div>
              <div>
                <label htmlFor="tgl-kirim" className={label}>
                  Tanggal kirim *
                </label>
                <input
                  id="tgl-kirim"
                  required
                  type="date"
                  value={deliveryDate}
                  min={receiveDate || undefined}
                  onChange={(event) => {
                    setDeliveryDate(event.target.value);
                    setError("");
                  }}
                  className={field}
                />
              </div>
            </div>
          </section>

          <section
            className={`${card} p-4 lg:p-5`}
            aria-label="Ringkasan transaksi"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#123d55]">Rincian Perhitungan</h2>
              <span className="rounded bg-[#e8f4f7] px-2 py-1 text-[10px] font-semibold text-[#087a83]">
                IDR
              </span>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-navy-600">Total kuantitas</dt>
                <dd className="font-semibold text-[#123d55]">
                  {itemCount.toLocaleString("id-ID")} pcs
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-navy-600">Subtotal transaksi</dt>
                <dd className="font-semibold text-[#123d55]">
                  {formatRupiah(estimatedTotal)}
                </dd>
              </div>
            </dl>
            <div className="mt-4 rounded-xl bg-[#062f46] p-4 text-white">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-white/70">
                Estimasi total transaksi
              </p>
              <p className="mt-1 text-2xl font-bold">
                {formatRupiah(estimatedTotal)}
              </p>
              <p className="mt-1 text-[10px] text-white/70">
                Tarif final dihitung backend dari katalog aktif.
              </p>
            </div>
            <button
              type="submit"
              disabled={
                saving ||
                !customerId ||
                !items.length ||
                !options.customers.length ||
                !options.goods.length
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#083e56] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Menyimpan transaksi..." : "Simpan Transaksi"}
            </button>
            <button
              type="button"
              onClick={resetForm}
              disabled={saving}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-medium text-navy-600 hover:bg-[#f0f3ff] disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden />
              Reset Formulir
            </button>
          </section>
        </aside>
      </div>
    </form>
  );
}