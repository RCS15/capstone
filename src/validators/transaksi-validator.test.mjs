import assert from "node:assert/strict";
import test from "node:test";
import {
  TransaksiValidationError,
  validateCreateTransaksi,
} from "./transaksi-validator.js";

test("transaction validation rejects duplicate goods IDs regardless of UUID casing", () => {
  const idBarang = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

  assert.throws(
    () =>
      validateCreateTransaksi({
        id_pelanggan: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        tgl_terima: "2026-12-01",
        tgl_kirim: "2026-12-02",
        detail: [
          {
            id_barang: idBarang,
            jumlah_reguler: 1,
            jumlah_spotting: 0,
          },
          {
            id_barang: idBarang.toUpperCase(),
            jumlah_reguler: 1,
            jumlah_spotting: 0,
          },
        ],
      }),
    TransaksiValidationError
  );
});
