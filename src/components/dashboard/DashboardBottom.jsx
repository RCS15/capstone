"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  CalendarDays,
  ClipboardList,
  Package,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import { apiRequest } from "@/lib/api";

const CATEGORY_LABELS = { villa: "Villa", spa: "Spa" };
const PANEL =
  "rounded-xl border border-[#e3e9f4] bg-white shadow-[0_2px_8px_rgba(15,39,71,0.04)]";
const FILTERS = [
  ["Semua", ""],
  ["Villa", "villa"],
  ["Spa", "spa"],
];
const PERIODS = [
  ["1 minggu", "week"],
  ["1 bulan", "month"],
  ["3 bulan", "3months"],
  ["6 bulan", "6months"],
  ["1 tahun", "year"],
];

function formatNumber(value) {
  return (Number(value) || 0).toLocaleString("id-ID");
}

function formatRupiah(value) {
  return `Rp ${formatNumber(value)}`;
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}

function formatTrendLabel(value, grouping) {
  if (grouping === "day") return String(Number(value.slice(-2)));
  const date = new Date(`${value}-01T12:00:00Z`);
  return new Intl.DateTimeFormat("id-ID", {
    month: "short",
    timeZone: "UTC",
  }).format(date);
}

function SummaryCards({ summary, periodLabel }) {
  const cards = [
    {
      label: "Transaksi hari ini",
      value: formatNumber(summary.transaksiHariIni),
      unit: "nota",
      icon: ClipboardList,
    },
    {
      label: `Transaksi (${periodLabel})`,
      value: formatNumber(summary.transaksiPeriode),
      unit: "nota",
      icon: CalendarDays,
    },
    {
      label: `Mitra (${periodLabel})`,
      value: formatNumber(summary.mitraPeriode),
      unit: "mitra",
      icon: UsersRound,
    },
    {
      label: `Barang diterima (${periodLabel})`,
      value: formatNumber(summary.barangPeriode),
      unit: "item",
      icon: Package,
    },
  ];

  return (
    <section
      aria-label={`Ringkasan transaksi ${periodLabel}`}
      className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3"
    >
      {cards.map((card) => (
        <StatCard
          key={card.label}
          {...card}
          valueClass="text-[#123d55]"
        />
      ))}
    </section>
  );
}

function Categories({ categories }) {
  return (
    <section className={`${PANEL} p-4`} aria-label="Transaksi per kategori">
      <div>
        <h2 className="text-base font-bold text-[#123d55]">Transaksi per kategori</h2>
        <p className="mt-1 text-xs text-navy-600">
          Jumlah nota pada periode terpilih menurut kategori pelanggan.
        </p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {categories.map((category) => (
          <div key={category.kategori} className="rounded-lg bg-[#f2f4ff] p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#123d55]">
                <Building2 className="h-4 w-4 text-[#128b8b]" aria-hidden />
                {category.nama}
              </p>
              <span className="text-xs font-bold text-[#123d55]">
                {formatNumber(category.jumlah)} nota
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`Porsi transaksi ${category.nama}`}
              aria-valuenow={category.persentase}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white"
            >
              <div
                className="h-full rounded-full bg-[#29bdb2]"
                style={{ width: `${category.persentase}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function formatChartValue(value, metric) {
  if (metric === "pendapatan") {
    if (value >= 1_000_000) {
      return `Rp ${(value / 1_000_000).toLocaleString("id-ID", {
        maximumFractionDigits: 1,
      })} jt`;
    }
    if (value >= 1_000) return `Rp ${Math.round(value / 1_000)} rb`;
    return formatRupiah(value);
  }
  return formatNumber(value);
}

function TrendChart({ title, metric, days, grouping, villaKey, spaKey }) {
  const width = Math.max(560, days.length * 22 + 60);
  const height = 220;
  const left = 58;
  const right = 12;
  const top = 14;
  const bottom = 28;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const values = days.flatMap((day) => [day[villaKey], day[spaKey]]);
  const maximum = Math.max(0, ...values);
  const scale = maximum || 1;
  const groupWidth = plotWidth / days.length;
  const barWidth = Math.min(7, groupWidth * 0.32);
  const gap = 2;
  const series = [
    { name: "Villa", key: villaKey, color: "#087a83" },
    { name: "Spa", key: spaKey, color: "#29bdb2" },
  ];

  return (
    <section className={`${PANEL} min-w-0 p-4`} aria-label={title}>
      <h3 className="text-sm font-bold text-[#123d55]">{title}</h3>
      <div className="mt-3 overflow-x-auto">
        <svg
          role="img"
          aria-label={`${title} ${grouping === "day" ? "harian" : "bulanan"} Villa dan Spa`}
          viewBox={`0 0 ${width} ${height}`}
          className="block h-auto w-full min-w-[560px]"
        >
          {[0, 0.5, 1].map((fraction) => {
            const y = top + plotHeight * (1 - fraction);
            return (
              <g key={fraction}>
                <line
                  x1={left}
                  x2={width - right}
                  y1={y}
                  y2={y}
                  stroke="#e8edf5"
                  strokeDasharray={fraction === 0 ? undefined : "3 4"}
                />
                <text
                  x={left - 7}
                  y={y + 3}
                  textAnchor="end"
                  fill="#64748b"
                  fontSize="9"
                >
                  {formatChartValue(maximum * fraction, metric)}
                </text>
              </g>
            );
          })}
          {days.map((day, index) => {
            const center = left + groupWidth * (index + 0.5);
            const pairWidth = barWidth * 2 + gap;
            const showLabel =
              grouping === "month" ||
              index === 0 ||
              (index + 1) % 5 === 0 ||
              index === days.length - 1;

            return (
              <g key={day.tanggal}>
                {series.map((item, seriesIndex) => {
                  const value = Number(day[item.key]) || 0;
                  const barHeight = (value / scale) * plotHeight;
                  const x =
                    center -
                    pairWidth / 2 +
                    seriesIndex * (barWidth + gap);
                  return (
                    <g key={item.name}>
                      <title>
                        {`${item.name}, ${day.tanggal}: ${formatChartValue(value, metric)}`}
                      </title>
                      <rect
                        x={x}
                        y={top + plotHeight - barHeight}
                        width={barWidth}
                        height={barHeight}
                        rx="2"
                        fill={item.color}
                      />
                    </g>
                  );
                })}
                {showLabel && (
                  <text
                    x={center}
                    y={height - 8}
                    textAnchor="middle"
                    fill="#64748b"
                    fontSize="9"
                  >
                    {formatTrendLabel(day.tanggal, grouping)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex gap-4 text-xs text-navy-600" aria-hidden="true">
        {series.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
            {item.name}
          </span>
        ))}
      </div>
    </section>
  );
}

function DailyTrends({ days, grouping, periodLabel }) {
  return (
    <section aria-label="Grafik pendapatan dan barang diterima">
      <div className="mb-3">
        <h2 className="text-base font-bold text-[#123d55]">Tren transaksi {periodLabel}</h2>
        <p className="mt-1 text-xs text-navy-600">
          Perbandingan pendapatan dan barang diterima per{" "}
          {grouping === "day" ? "hari" : "bulan"} untuk Villa dan Spa.
        </p>
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <TrendChart
          title="Pendapatan"
          metric="pendapatan"
          days={days}
          grouping={grouping}
          villaKey="villaPendapatan"
          spaKey="spaPendapatan"
        />
        <TrendChart
          title="Barang diterima"
          metric="barang"
          days={days}
          grouping={grouping}
          villaKey="villaBarang"
          spaKey="spaBarang"
        />
      </div>
    </section>
  );
}

function TopLists({ topMitra, topBarang, periodLabel }) {
  return (
    <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
      <section className={`${PANEL} p-4`} aria-label="Top lima mitra">
        <div>
          <h2 className="text-base font-bold text-[#123d55]">Top 5 mitra transaksi</h2>
          <p className="mt-1 text-xs text-navy-600">
            Peringkat berdasarkan jumlah nota {periodLabel}.
          </p>
        </div>
        {topMitra.length ? (
          <ol className="mt-4 divide-y divide-line">
            {topMitra.map((partner, index) => (
              <li
                key={partner.id_pelanggan}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e8f4f7] text-sm font-bold text-[#087a83]">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#123d55]">
                      {partner.nama_pelanggan}
                    </p>
                    <p className="text-xs text-navy-600">
                      {CATEGORY_LABELS[partner.kategori] ?? "Kategori tidak diketahui"}
                    </p>
                  </div>
                </div>
                <p className="shrink-0 rounded-md bg-[#edf2ff] px-2 py-1 text-xs font-bold text-[#123d55]">
                  {formatNumber(partner.jumlah_transaksi)} nota
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 rounded-lg bg-[#f2f4ff] p-3 text-xs text-navy-600">
            Belum ada transaksi mitra pada periode ini.
          </p>
        )}
      </section>

      <section className={`${PANEL} p-4`} aria-label="Barang terbanyak diterima">
        <div>
          <h2 className="text-base font-bold text-[#123d55]">Barang paling banyak diterima</h2>
          <p className="mt-1 text-xs text-navy-600">
            Diurutkan berdasarkan jumlah barang pada detail nota {periodLabel}.
          </p>
        </div>
        {topBarang.length ? (
          <ol className="mt-4 divide-y divide-line">
            {topBarang.map((item, index) => (
              <li
                key={item.id_barang}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#e8f4f7] text-sm font-bold text-[#087a83]">
                    {index + 1}
                  </span>
                  <p className="truncate text-sm font-semibold text-[#123d55]">
                    {item.nama_barang}
                  </p>
                </div>
                <p className="shrink-0 rounded-md bg-[#edf2ff] px-2 py-1 text-xs font-bold text-[#123d55]">
                  {formatNumber(item.jumlah)} item
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-3 rounded-lg bg-[#f2f4ff] p-3 text-xs text-navy-600">
            Belum ada detail barang pada transaksi periode ini.
          </p>
        )}
      </section>
    </div>
  );
}

function LatestTransactions({ transactions }) {
  const [filter, setFilter] = useState("");
  const rows = transactions.filter(
    (transaction) =>
      !filter || transaction.pelanggan?.kategori === filter
  );

  return (
    <section className={PANEL} aria-label="Transaksi terbaru">
      <div className="flex flex-wrap items-start justify-between gap-3 p-4 pb-3">
        <div>
          <h2 className="text-base font-bold text-[#123d55]">10 transaksi terbaru</h2>
          <p className="mt-1 text-xs text-navy-600">
            Data nota langsung dari database.
          </p>
        </div>
        <div role="tablist" aria-label="Filter kategori transaksi" className="inline-flex rounded-lg bg-[#f0f3fc] p-1">
          {FILTERS.map(([label, value]) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium ${
                filter === value
                  ? "bg-[#083e56] text-white shadow-sm"
                  : "text-navy-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead className="bg-[#f2f4ff] text-[10px] uppercase tracking-wide text-navy-600">
            <tr>
              {["Nomor nota", "Tanggal terima", "Nama mitra", "Kategori", "Total item", "Total transaksi"].map(
                (heading) => (
                  <th key={heading} scope="col" className="px-3 py-3 font-semibold">
                    {heading}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((transaction) => {
              const kategori = transaction.pelanggan?.kategori;
              return (
                <tr key={transaction.nomor_nota} className="border-b border-[#edf0f7] last:border-0">
                  <td className="whitespace-nowrap px-3 py-3 font-bold text-[#123d55]">
                    {transaction.nomor_nota}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-navy-600">
                    {formatDate(transaction.tgl_terima)}
                  </td>
                  <td className="px-3 py-3 text-xs font-medium text-[#123d55]">
                    {transaction.pelanggan?.nama_pelanggan ?? "-"}
                  </td>
                  <td className="px-3 py-3">
                    {kategori ? CATEGORY_LABELS[kategori] ?? kategori : "-"}
                  </td>
                  <td className="px-3 py-3 text-xs">
                    {formatNumber(transaction.total_item)} item
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs font-bold text-[#123d55]">
                    {formatRupiah(transaction.total_keseluruhan)}
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-navy-600">
                  Belum ada transaksi pada kategori ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="px-4 pb-4 pt-3 text-xs text-navy-600">
        Menampilkan {rows.length} dari {transactions.length} transaksi terbaru.
      </p>
    </section>
  );
}

export default function DashboardBottom() {
  const [period, setPeriod] = useState("month");
  const [requestNumber, setRequestNumber] = useState(0);
  const [state, setState] = useState({ status: "loading", data: null, error: "" });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest(`/api/dashboard?periode=${period}`, { signal: controller.signal })
      .then((result) => {
        if (active) {
          setState({ status: "success", data: result.data, error: "" });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setState({ status: "error", data: null, error: error.message });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [period, requestNumber]);

  if (state.status === "loading") {
    return (
      <div className="p-4 text-xs text-navy-600" role="status">
        Memuat data dashboard...
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className={`m-3 ${PANEL} p-4`} role="alert">
        <h1 className="text-lg font-bold text-[#123d55]">Data dashboard gagal dimuat</h1>
        <p className="mt-2 text-sm text-navy-600">{state.error}</p>
        <button
          type="button"
          onClick={() => {
            setState({ status: "loading", data: null, error: "" });
            setRequestNumber((number) => number + 1);
          }}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#083e56] px-4 py-2 text-sm font-semibold text-white"
        >
          <RefreshCw className="h-4 w-4" aria-hidden />
          Coba lagi
        </button>
      </div>
    );
  }

  const { data } = state;

  return (
    <div className="min-h-full space-y-4 bg-[#f0f3ff] p-3 lg:p-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#123d55] lg:text-2xl">Dashboard</h1>
          <p className="mt-1 text-xs text-navy-600">
            Data {data.periodLabel.toLowerCase()} ({formatDate(data.mulai)} –{" "}
            {formatDate(data.sampai)}).
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-[#123d55]">
          Periode
          <select
            aria-label="Pilih periode dashboard"
            value={period}
            onChange={(event) => {
              setState({ status: "loading", data: null, error: "" });
              setPeriod(event.target.value);
            }}
            className="rounded-lg border border-[#d6deed] bg-white px-3 py-2 text-sm"
          >
            {PERIODS.map(([label, value]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
      </header>
      <SummaryCards summary={data.summary} periodLabel={data.periodLabel.toLowerCase()} />
      <Categories categories={data.categories} />
      <DailyTrends
        days={data.grafikHarian}
        grouping={data.grouping}
        periodLabel={data.periodLabel.toLowerCase()}
      />
      <TopLists
        topMitra={data.topMitra}
        topBarang={data.topBarang}
        periodLabel={data.periodLabel.toLowerCase()}
      />
      <LatestTransactions transactions={data.transaksiTerbaru} />
    </div>
  );
}
