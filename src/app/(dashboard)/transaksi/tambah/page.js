import AddTransactionView from "@/components/transaksi/AddTransactionView";

export const metadata = { title: "Tambah Transaksi | Bali Puspa Laundry" };

export default async function TambahTransaksiPage({ searchParams }) {
  const { mode } = await searchParams;
  return <AddTransactionView initialMode={mode === "scan" ? "scan" : "manual"} />;
}
