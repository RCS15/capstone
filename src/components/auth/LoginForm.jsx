"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { login } from "@/lib/auth";

function EyeIcon({ open }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M4 4l16 16" />}
    </svg>
  );
}

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-navy-400 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-500/20 aria-[invalid=true]:border-danger aria-[invalid=true]:focus:ring-danger/20";

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const next = {};
    if (!email.trim()) next.email = "Email wajib diisi.";
    else if (!/^\S+@\S+\.\S+$/.test(email)) next.email = "Format email belum benar, contoh: nama@perusahaan.com.";
    if (!password) next.password = "Kata sandi wajib diisi.";
    return next;
  }

  function clearError(field) {
    setErrors((prev) => ({ ...prev, [field]: undefined }));
    setFormError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return; // cegah double submit

    const next = validate();
    setErrors(next);
    setFormError("");
    if (Object.keys(next).length) return;

    setLoading(true);
    let success = false;
    try {
      const result = await login({ email: email.trim(), password });

      if (!result.success) {
        setFormError(result.message || "Login gagal. Coba lagi.");
        return;
      }

      success = true;
      router.replace("/dashboard");
    } catch {
      setFormError("Terjadi kesalahan. Coba lagi beberapa saat.");
    } finally {
      // Saat berhasil, tombol tetap nonaktif sampai halaman berpindah.
      if (!success) setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-[0_8px_30px_rgba(15,39,71,0.07)]">
      <div className="flex flex-col items-center text-center">
        <Image
          src="/logo.png"
          alt="Bali Puspa Laundry"
          width={512}
          height={509}
          priority
          className="h-28 w-auto"
        />
        <h1 className="sr-only">Bali Puspa Laundry</h1>
        <span className="mt-3 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-medium text-brand-700">
          Management System
        </span>
      </div>

      <div className="mt-7">
        <h2 className="text-xl font-bold">Selamat datang kembali</h2>
        <p className="mt-1 text-sm text-navy-600">
          Masuk untuk mengelola operasional laundry Anda secara efisien.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="admin@balipuspalaundry.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />
          {errors.email && (
            <p id="email-error" className="mt-1.5 text-xs text-danger">{errors.email}</p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
            Kata sandi
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError("password");
              }}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={`${inputClass} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-navy-400 transition hover:text-navy-900 focus-visible:outline-2 focus-visible:outline-brand-500"
            >
              <EyeIcon open={showPassword} />
            </button>
          </div>
          {errors.password && (
            <p id="password-error" className="mt-1.5 text-xs text-danger">{errors.password}</p>
          )}
        </div>

        {formError && (
          <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-brand-600 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>
    </div>
  );
}
