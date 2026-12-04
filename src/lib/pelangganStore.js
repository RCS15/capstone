"use client";

import { useSyncExternalStore } from "react";
import { pelanggan as seed } from "@/data/pelanggan";

// Penyimpanan SEMENTARA di localStorage browser (daftar pelanggan utuh).
// Saat backend siap, ganti usePelanggan() dan setPelanggan() dengan panggilan API.
const KEY = "bpl_pelanggan";
const EVENT = "bpl:pelanggan";
let cache = { raw: undefined, val: seed };

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw !== cache.raw) cache = { raw, val: raw ? JSON.parse(raw) : seed };
  } catch {
    /* localStorage tidak tersedia: pakai data contoh */
  }
  return cache.val;
}

function subscribe(cb) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function usePelanggan() {
  return useSyncExternalStore(subscribe, read, () => seed);
}

export function setPelanggan(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}
