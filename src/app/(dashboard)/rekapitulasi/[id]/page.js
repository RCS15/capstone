import RekapCustomerDetailView from "@/components/rekap/RekapCustomerDetailView";

export const metadata = { title: "Detail Rekapitulasi | Bali Puspa Laundry" };

export default async function RekapPelangganPage({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return (
    <RekapCustomerDetailView
      id={id}
      initialMonth={typeof query?.bulan === "string" ? query.bulan : undefined}
      initialYear={typeof query?.tahun === "string" ? query.tahun : undefined}
    />
  );
}
