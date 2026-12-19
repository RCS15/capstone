import assert from "node:assert/strict";
import test from "node:test";
import {
  groupTransactionsByDay,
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

test("monthly invoice groups notes by day and sums daily quantity and amount", () => {
  const days = groupTransactionsByDay([
    {
      tgl_terima: "2026-11-02",
      nomor_nota: "BP-003",
      total_item: 4,
      total_keseluruhan: 700,
    },
    {
      tgl_terima: "2026-11-01",
      nomor_nota: "BP-002",
      total_item: 2,
      total_keseluruhan: 150,
    },
    {
      tgl_terima: "2026-11-01",
      nomor_nota: "BP-001",
      total_item: 3,
      total_keseluruhan: 350,
    },
  ]);

  assert.deepEqual(days, [
    {
      tanggal: "2026-11-01",
      nomorNota: ["BP-002", "BP-001"],
      jumlahPcs: 5,
      total: 500,
    },
    {
      tanggal: "2026-11-02",
      nomorNota: ["BP-003"],
      jumlahPcs: 4,
      total: 700,
    },
  ]);
});
