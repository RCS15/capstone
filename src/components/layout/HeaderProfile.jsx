"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

export default function HeaderProfile() {
  const [state, setState] = useState({ 
    status: "loading", 
    nama: "", 
    error: "",
    role: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiRequest("/api/auth/me", { signal: controller.signal })
      .then(({ data }) => {

        if (typeof data?.nama !== "string" || !data.nama.trim()) {
          throw new Error("Nama pengguna tidak tersedia.");
        }

        const rolePengguna = typeof data?.role === "string" && data.role.trim() ? data.role.trim() : "Staf";

        if (active) {
          setState({ 
            status: "success", 
            nama: data.nama.trim(), 
            error: "" ,
            role: rolePengguna
          });
        }
      })
      .catch((error) => {
        if (active && error.name !== "AbortError") {
          setState({ 
            status: "error", 
            nama: "", 
            role: "",
            error: error.message 
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  if (state.status === "loading") {
    return (
      <span className="h-9 w-20 animate-pulse rounded-lg bg-surface" role="status">
        <span className="sr-only">Memuat profil</span>
      </span>
    );
  }

  if (state.status === "error") {
    return (
      <span className="max-w-40 text-right text-xs text-danger" role="alert">
        {state.error}
      </span>
    );
  }

  const inisial = state.nama
    .split(/\s+/)
    .slice(0, 2)
    .map((bagian) => bagian[0])
    .join("")
    .toUpperCase();

  return (
    <>
      <div className="hidden text-right leading-tight sm:block">
        <p className="text-sm font-semibold">{state.nama}</p>
        <p className="text-xs text-navy-400">{state.role}</p>
      </div>
      <span
        aria-hidden
        className="grid h-9 w-9 place-items-center rounded-full bg-brand-600 text-sm font-bold text-white"
      >
        {inisial}
      </span>
    </>
  );
}
