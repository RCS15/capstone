"use client";

import { useEffect, useState } from "react";
import {
  Download,
  Sparkles,
  Bot,
  TriangleAlert,
  Lightbulb,
  ChevronDown,
} from "lucide-react";
import Badge from "@/components/ui/Badge";

const card = "rounded-xl bg-white p-6";
const btnLight =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-ink";
const btnDark =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60";

export default function AnalitikView() {
  const [periode, setPeriode] = useState("3 bulan ke depan");
  const [loading, setLoading] = useState(false);
  const [insight, setInsight] = useState(null);
  const [insightError, setInsightError] = useState("");

  async function refresh(targetPeriod = periode) {
    setLoading(true);
    setInsight(null);
    setInsightError("");
    try {
      const response = await fetch("/api/ai/generate-insight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ period: targetPeriod }),
      });
      const data = await response.json();
      if (!response.ok) {
        setInsightError(
          response.status === 429
            ? "Layanan AI sedang mencapai batas penggunaan. Silakan coba lagi nanti."
            : response.status === 422
            ? data?.message || "Belum ada transaksi dalam 90 hari terakhir."
            : response.status >= 500
            ? "Layanan AI sedang tidak tersedia. Silakan coba beberapa saat lagi."
            : "Analisis AI gagal dimuat. Silakan coba lagi."
        );
        return;
      }
      setInsight(data);
    } catch {
      setInsightError("Terjadi gangguan saat memuat analisis AI. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh("3 bulan ke depan");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const strategiList = Array.isArray(insight?.strategi_3_bulan)
    ? insight.strategi_3_bulan
    : [];
  const risikoList = Array.isArray(insight?.catatan_risiko)
    ? insight.catatan_risiko
    : insight?.catatan_risiko
    ? [insight.catatan_risiko]
    : [];

  return (
    <div className="space-y-6 p-4 lg:p-8 print:space-y-4 print:bg-white print:p-0">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="hidden text-xs font-bold uppercase tracking-[0.2em] text-slate-600 print:block">
            Bali Puspa Laundry
          </p>
          <p className="text-xs text-navy-600 print:hidden">
            Operasional / Pusat Kontrol Laundry /{" "}
            <b className="text-ink">Analisis Data &amp; Intelijen Bisnis</b>
          </p>
          <h1 className="mt-1 text-2xl font-bold text-ink lg:text-3xl print:text-slate-900">
            <span className="print:hidden">Business Analytics &amp; AI Insights</span>
            <span className="hidden print:inline">
              Laporan Analitik &amp; Insight Bisnis
            </span>
          </h1>
          <p className="mt-1 max-w-xl text-sm text-navy-600">
            Pantau performa finansial, volume cucian linen, retensi mitra villa,
            dan rekomendasi operasional berbasis AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 print:hidden">
          <div className="relative">
            <select
              aria-label="Periode"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className={`${btnLight} appearance-none pr-9`}
            >
              <option value="3 bulan ke depan">
                Proyeksi 3 Bulan (Des 2026 - Feb 2027)
              </option>
              <option value="Kuartal 1 2027">Kuartal 1 (Jan - Mar 2027)</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
              aria-hidden
            />
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!insight || loading}
            title={!insight ? "Muat insight sebelum ekspor." : undefined}
            className={`${btnLight} disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Download className="h-4 w-4" aria-hidden /> Ekspor Laporan
          </button>
          <button
            type="button"
            onClick={() => refresh(periode)}
            disabled={loading}
            className={btnDark}
          >
            <Sparkles className="h-4 w-4" aria-hidden />{" "}
            {loading ? "Menganalisis…" : "Refresh Analisis AI"}
          </button>
        </div>
      </header>

      <section
        className={`${card} border-l-4 border-ink print:border-0 print:p-0 print:shadow-none`}
        aria-label="AI insights"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5 print:border-slate-300">
          <div className="flex items-start gap-4">
            <span
              aria-hidden
              className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-white print:hidden"
            >
              <Bot className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">
                AI Insights &amp; Analisis Transaksi
              </h2>
              <p className="mt-1 text-sm text-navy-600">
                Rekomendasi strategi bisnis berdasarkan transaksi aktual dari
                database.
              </p>
            </div>
          </div>
          <div className="print:hidden">
            <Badge
              tone={
                insightError
                  ? "red"
                  : loading
                  ? "blue"
                  : insight
                  ? "green"
                  : "gray"
              }
            >
              {insightError
                ? "AI Service Bermasalah"
                : loading
                ? "Memproses AI..."
                : insight
                ? "AI Service Terhubung"
                : "Menunggu Analisis"}
            </Badge>
          </div>
        </div>

        {/* Hasil Rekomendasi Bisnis dari POST /api/v1/generate-insight */}
        <div className="mt-5 rounded-xl bg-surface p-5 print:mt-4 print:bg-white print:p-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-ink">
              <Sparkles className="h-5 w-5 text-brand-600" aria-hidden />
              Rekomendasi Strategi Bisnis AI ({periode})
            </h3>
            {insight && (
              <span className="text-xs font-medium text-brand-600 print:hidden">
                Diperbarui berdasarkan data transaksi aktual
              </span>
            )}
          </div>
          {insight?.data_source && (
            <p className="mt-2 text-xs text-navy-600 print:hidden">
              Sumber: transaksi database {insight.data_source.period.start} s.d.{" "}
              {insight.data_source.period.end} ·{" "}
              {insight.data_source.transaction_count.toLocaleString("id-ID")}{" "}
              nota · omzet Rp{" "}
              {Number(insight.data_source.revenue_idr).toLocaleString("id-ID")}
            </p>
          )}
          {insight?.data_source && (
            <div className="mt-4 hidden grid-cols-3 gap-3 border-y border-slate-300 py-3 print:grid">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Periode sumber data
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {insight.data_source.period.start} s.d.{" "}
                  {insight.data_source.period.end}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Jumlah transaksi
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {insight.data_source.transaction_count.toLocaleString("id-ID")}{" "}
                  nota
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Total omzet
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  Rp{" "}
                  {Number(insight.data_source.revenue_idr).toLocaleString(
                    "id-ID"
                  )}
                </p>
              </div>
            </div>
          )}

          {insightError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-danger print:hidden"
            >
              <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              <div>
                <p className="font-semibold">Analisis AI belum tersedia</p>
                <p className="mt-1">{insightError}</p>
              </div>
            </div>
          )}

          {loading && !insight && (
            <p className="mt-4 text-sm text-navy-600" role="status">
              Sedang menyusun analisis performa dan strategi 3 bulan dari AI
              Service...
            </p>
          )}

          {insight && (
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 lg:grid-cols-2 print:grid-cols-2">
                <div className="rounded-xl bg-white p-4 print:break-inside-avoid print:border print:border-slate-200">
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                    Ringkasan Performa
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-600">
                    {insight.ringkasan_performa}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-4 print:break-inside-avoid print:border print:border-slate-200">
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                    Analisis Tren &amp; Layanan
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-navy-600">
                    {Array.isArray(insight.analisis_tren)
                      ? insight.analisis_tren.join(" ")
                      : insight.analisis_tren}
                  </p>
                </div>
              </div>

              {strategiList.length > 0 && (
                <div>
                  <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-ink">
                    Rencana Aksi Strategis (3 Bulan ke Depan)
                  </p>
                  <div className="grid gap-3 md:grid-cols-3 print:grid-cols-2">
                    {strategiList.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-line bg-white p-4 text-sm print:break-inside-avoid print:border-slate-300"
                      >
                        <p className="flex items-center gap-1.5 font-bold text-ink">
                          <Lightbulb
                            className="h-4 w-4 shrink-0 text-brand-600"
                            aria-hidden
                          />
                          {item.fokus || `Strategi #${idx + 1}`}
                        </p>
                        <p className="mt-2 text-navy-600">{item.rekomendasi}</p>
                        {item.dampak_yang_diharapkan && (
                          <p className="mt-3 rounded-lg bg-mint-soft px-2.5 py-1.5 text-xs font-semibold text-ink">
                            Dampak: {item.dampak_yang_diharapkan}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {risikoList.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm print:break-inside-avoid print:border-slate-300 print:bg-white">
                  <p className="flex items-center gap-2 font-bold text-amber-900 print:text-slate-900">
                    <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
                    Catatan Risiko &amp; Mitigasi
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-amber-900/90 print:text-slate-800">
                    {risikoList.map((risiko, idx) => (
                      <li key={idx}>
                        {typeof risiko === "string"
                          ? risiko
                          : risiko.risiko || JSON.stringify(risiko)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <p className="hidden border-t border-slate-300 pt-3 text-xs text-slate-600 print:block">
                Laporan ini merangkum transaksi pada periode sumber di atas.
                Rekomendasi AI adalah bahan pertimbangan, bukan pengganti
                verifikasi data dan keputusan bisnis.
              </p>
            </div>
          )}
        </div>

      </section>

    </div>
  );
}