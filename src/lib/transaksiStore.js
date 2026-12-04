"use client";

import { useMemo, useSyncExternalStore } from "react";
import { transaksi as seed } from "@/data/transaksi";

// Penyimpanan SEMENTARA di localStorage browser agar prototipe berjalan tanpa backend.
// Saat backend siap, ganti isi addTransaksi(), updateTransaksi(), dan useTransaksi() dengan panggilan API.
const KEY = "bpl_transaksi"; // nota buatan pengguna
const KEY_PATCH = "bpl_transaksi_patch"; // perubahan (mis. status) per id, termasuk untuk data contoh
const EVENT = "bpl:transaksi";
const EMPTY_LIST = [];
const EMPTY_MAP = {};
const caches = {};

function read(key, empty) {
  try {
    const raw = localStorage.getItem(key);
    if (!caches[key] || caches[key].raw !== raw) caches[key] = { raw, val: raw ? JSON.parse(raw) : empty };
  } catch {
    /* localStorage tidak tersedia: abaikan */
  }
  return (caches[key] ?? { val: empty }).val;
}

function subscribe(cb) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(EVENT));
}

export function useTransaksi() {
  const mine = useSyncExternalStore(subscribe, () => read(KEY, EMPTY_LIST), () => EMPTY_LIST);
  const patches = useSyncExternalStore(subscribe, () => read(KEY_PATCH, EMPTY_MAP), () => EMPTY_MAP);
  return useMemo(() => [...mine, ...seed].map((t) => (patches[t.id] ? { ...t, ...patches[t.id] } : t)), [mine, patches]);
}

// true setelah halaman hidrasi di browser (data localStorage baru bisa dibaca setelah itu).
export function useHydrated() {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}

export function nextId() {
  const nums = [...read(KEY, EMPTY_LIST), ...seed].map((t) => parseInt(t.id.replace(/\D/g, ""), 10));
  return `TRX-${Math.max(...nums) + 1}`;
}

export function addTransaksi(tx) {
  write(KEY, [tx, ...read(KEY, EMPTY_LIST)]);
}

export function updateTransaksi(id, patch) {
  const map = read(KEY_PATCH, EMPTY_MAP);
  write(KEY_PATCH, { ...map, [id]: { ...map[id], ...patch } });
}
