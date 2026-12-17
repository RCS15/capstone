import assert from "node:assert/strict";
import test from "node:test";
import {
  buildInsightSummary,
  getRecentInsightPeriod,
} from "./ai-insight.js";

test("summarizes transactions and item details from actual rows", () => {
  const summary = buildInsightSummary(
    [
      {
        id_pelanggan: "customer-a",
        tgl_terima: "2026-10-10",
        total_keseluruhan: 10000,
        pelanggan: { kategori: "villa" },
      },
      {
        id_pelanggan: "customer-b",
        tgl_terima: "2026-10-11",
        total_keseluruhan: 5000,
        pelanggan: [{ kategori: "spa" }],
      },
    ],
    [
      {
        id_barang: "item-a",
        jumlah_reguler: 2,
        jumlah_spotting: 1,
        harga_spotting: 1000,
        barang: [{ id_barang: "item-a", nama_barang: "Handuk" }],
      },
    ],
    { start: "2026-09-19", end: "2026-12-17" }
  );

  assert.equal(summary.transactions.count, 2);
  assert.equal(summary.transactions.revenue_idr, 15000);
  assert.equal(summary.transactions.average_order_value_idr, 7500);
  assert.equal(summary.partners.active_count, 2);
  assert.deepEqual(summary.partners.transactions_by_category, {
    villa: 1,
    spa: 1,
  });
  assert.equal(summary.services.spotting_items, 1);
  assert.equal(summary.services.spotting_volume_share_percent, 33.3);
  assert.equal(summary.services.spotting_revenue_idr, 1000);
  assert.deepEqual(summary.top_items, [{ name: "Handuk", quantity: 3 }]);
});

test("uses a rolling 90-day source window", () => {
  assert.deepEqual(getRecentInsightPeriod("2026-12-17"), {
    start: "2026-09-19",
    end: "2026-12-17",
  });
});
