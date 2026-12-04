import LoginForm from "@/components/auth/LoginForm";

export const metadata = { title: "Masuk | Bali Puspa Laundry" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <LoginForm />
    </main>
  );
}
