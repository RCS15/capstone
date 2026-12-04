// Autentikasi SEMENTARA (mock) agar UI bisa dikerjakan tanpa backend.
// Saat backend siap, ganti isi dua fungsi ini dengan fetch ke API
// (mis. POST /api/auth/login dan /api/auth/logout). Komponen UI tidak perlu diubah.

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

export async function login({ email, password }) {
  await delay(600);
  if (!email || !password) {
    return { success: false, message: "Email dan kata sandi wajib diisi." };
  }
  return { success: true, message: "Login berhasil" };
}

export async function logout() {
  await delay(200);
  return { success: true, message: "Logout berhasil" };
}
