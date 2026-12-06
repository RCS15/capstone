import assert from "node:assert/strict";
import test from "node:test";
import {
  getTransactionDateRange,
  groupTransactionsByCustomer,
  sumTransactionTotals,
} from "./rekap.js";

test("monthly rekap uses exact month boundaries and sums backend amounts", () => {
  assert.deepEqual(getTransactionDateRange({ bulan: "02", tahun: "2024" }), {
    mulai: "2024-02-01",
    sampai: "2024-02-29",
  });

  const transactions = [
    {
      id_pelanggan: "customer-a",
      pelanggan: { nama_pelanggan: "Villa A" },
      total_keseluruhan: 12000,
    },
    {
      id_pelanggan: "customer-a",
      pelanggan: [{ nama_pelanggan: "Villa A" }],
      total_keseluruhan: 250.5,
    },
    {
      id_pelanggan: "customer-b",
      pelanggan: { nama_pelanggan: "Spa B" },
      total_keseluruhan: 0,
    },
  ];
  const customers = new Map([
    ["customer-a", { kategori: "villa" }],
    ["customer-b", { kategori: "spa" }],
  ]);
  const grouped = new Map(
    groupTransactionsByCustomer(transactions, customers).map((row) => [row.id, row])
  );

  assert.equal(sumTransactionTotals(transactions), 12250.5);
  assert.equal(grouped.get("customer-a").jumlahTransaksi, 2);
  assert.equal(grouped.get("customer-a").totalTagihan, 12250.5);
  assert.equal(grouped.get("customer-b").jumlahTransaksi, 1);
  assert.equal(grouped.get("customer-b").totalTagihan, 0);
});
