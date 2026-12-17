import assert from "node:assert/strict";
import test from "node:test";
import {
  groupTransactionDetails,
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

test("monthly invoice combines same item and price across transaction notes", () => {
  const details = groupTransactionDetails([
    {
      detail: [
        {
          id_barang: "item-a",
          barang: { id_barang: "item-a", nama_barang: "Handuk" },
          jumlah_reguler: 2,
          jumlah_spotting: 1,
          harga_normal: 1000,
          harga_spotting: 1500,
          total_harga_barang: 3500,
        },
      ],
    },
    {
      detail: [
        {
          id_barang: "item-a",
          barang: [{ id_barang: "item-a", nama_barang: "Handuk" }],
          jumlah_reguler: 3,
          jumlah_spotting: 0,
          harga_normal: 1000,
          harga_spotting: 1500,
          total_harga_barang: 3000,
        },
        {
          id_barang: "item-a",
          barang: { id_barang: "item-a", nama_barang: "Handuk" },
          jumlah_reguler: 1,
          jumlah_spotting: 0,
          harga_normal: 1200,
          harga_spotting: 1500,
          total_harga_barang: 1200,
        },
      ],
    },
  ]);

  assert.equal(details.length, 2);
  assert.deepEqual(details[0], {
    id: "item-a|1000|1500",
    nama: "Handuk",
    jumlahReguler: 5,
    jumlahSpotting: 1,
    hargaNormal: 1000,
    hargaSpotting: 1500,
    subtotal: 6500,
  });
  assert.equal(details[1].subtotal, 1200);
});
