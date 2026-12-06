import RekapView from "@/components/rekap/RekapView";

export const metadata = { title: "Rekapitulasi | Bali Puspa Laundry" };

export default async function RekapitulasiPage({ searchParams }) {
  const query = await searchParams;
  return (
    <RekapView
      initialMonth={typeof query?.bulan === "string" ? query.bulan : undefined}
      initialYear={typeof query?.tahun === "string" ? query.tahun : undefined}
    />
  );
}
