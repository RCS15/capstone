import CustomerDetailView from "@/components/pelanggan/CustomerDetailView";

export const metadata = { title: "Detail Pelanggan | Bali Puspa Laundry" };

export default async function DetailPelangganPage({ params }) {
  const { id } = await params;
  return <CustomerDetailView id={id} />;
}
