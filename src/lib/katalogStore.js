"use client";

import { useMemo, useSyncExternalStore } from "react";
import { katalog as base } from "@/data/layanan";

// Penyimpanan SEMENTARA di localStorage browser (daftar layanan utuh).
// Saat backend siap, ganti useKatalog() dan setKatalog() dengan panggilan API.
const KEY = "bpl_katalog";
const EVENT = "bpl:katalog";
const seed = base.map((k, i) => ({ id: i + 1, ...k, aktif: true }));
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

export const useKatalog = () => useSyncExternalStore(subscribe, read, () => seed);

// Hanya layanan aktif, untuk pilihan di form transaksi.
export function useKatalogAktif() {
  const all = useKatalog();
  return useMemo(() => all.filter((k) => k.aktif !== false), [all]);
}

export function setKatalog(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
}
