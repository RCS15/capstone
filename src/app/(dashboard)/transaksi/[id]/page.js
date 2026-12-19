import TransactionDetailView from "@/components/transaksi/TransactionDetailView";

export const metadata = { title: "Detail Transaksi | Bali Puspa Laundry" };

export default async function DetailTransaksiPage({ params }) {
  const { id } = await params;
  return <TransactionDetailView id={id} />;
}
