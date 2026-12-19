import assert from "node:assert/strict";
import test from "node:test";
import {
  validateCreatePelanggan,
  validateUpdatePelanggan,
  ValidationError,
} from "./pelanggan-validator.js";

test("customer create and update accept only digits for optional phone numbers", () => {
  const customer = {
    nama_pelanggan: "Villa Example",
    kategori: "villa",
    no_telepon: "08123456789",
  };

  assert.equal(validateCreatePelanggan(customer).no_telepon, "08123456789");
  assert.equal(validateUpdatePelanggan({ ...customer, no_telepon: "" }).no_telepon, null);
  assert.throws(
    () => validateCreatePelanggan({ ...customer, no_telepon: "+628123456789" }),
    ValidationError
  );
  assert.throws(
    () => validateUpdatePelanggan({ ...customer, no_telepon: "0812-345-6789" }),
    ValidationError
  );
});
