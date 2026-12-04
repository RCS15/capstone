// Data dummy Data Pelanggan. Ganti dengan data API saat backend siap.
export const pelanggan = [
  {
    id: 1, nama: "Villa Sunset Serenity", pic: "PIC: Made Wijaya", area: "Seminyak", alamat: "Jl. Kayu Aya No. 18", telepon: "+62 812-3890-1122", jenis: "Villa", transaksi: 48, pengeluaran: 24850000,
    email: "housekeeping@sunsetserenitybali.com", alamatLengkap: "Jl. Kayu Aya No. 18, Seminyak, Kec. Kuta, Kabupaten Badung, Bali 80361 (Akses Drop Gate Belakang Pos Keamanan 2)",
    catatan: "Harap gunakan deterjen hypoallergenic standar villa bintang 5 & softener aromaterapi Frangipani Bali. Pisahkan pencucian pool towel strip biru dengan bath towel putih."
  },
  { id: 2, nama: "The Kayana Villa", pic: "PIC: Ketut Sari", area: "Seminyak", alamat: "Jl. Petitenget", telepon: "+62 811-3980-4455", jenis: "Villa", transaksi: 36, pengeluaran: 18200000 },
  { id: 3, nama: "Villa Ombak Putih", pic: "PIC: Putu Mahendra", area: "Canggu", alamat: "Jl. Pantai Berawa", telepon: "+62 813-3771-9088", jenis: "Villa", transaksi: 31, pengeluaran: 16450000 },
  { id: 4, nama: "Bapak Wayan Suartana", pic: "Pelanggan Pribadi", area: "Denpasar Barat", alamat: "Jl. Teuku Umar", telepon: "+62 812-3841-992", jenis: "Regular", transaksi: 14, pengeluaran: 1420000 },
  { id: 5, nama: "Villa Melati Sanctuary", pic: "PIC: Komang Lestari", area: "Ubud", alamat: "Jl. Raya Sayan", telepon: "+62 819-9901-2233", jenis: "Villa", transaksi: 25, pengeluaran: 11200000 },
  { id: 6, nama: "Ibu Luh Putu Dewi", pic: "Pelanggan Pribadi", area: "Kuta Utara", alamat: "Jl. Raya Kerobokan", telepon: "+62 817-8823-4411", jenis: "Regular", transaksi: 9, pengeluaran: 980000 },
  { id: 7, nama: "Sarah Jenkins", pic: "Tamu Villa", area: "Canggu", alamat: "Villa Guest", telepon: "+62 878-6122-3344", jenis: "Regular", transaksi: 4, pengeluaran: 450000 },
];
export const rupiah = (n) => "Rp " + n.toLocaleString("id-ID");
