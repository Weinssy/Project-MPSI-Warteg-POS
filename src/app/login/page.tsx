import { ShieldCheck } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const initialWarning =
    params.error === "unauthorized"
      ? "Sesi staf tidak aktif atau sudah berakhir. Silakan masuk kembali."
      : undefined;

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream px-4 py-10">
      <div className="w-full max-w-md rounded-[10px] border border-rule bg-paper p-6 sm:p-8">
        <div className="border-b border-rule pb-5">
          <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-sand px-2.5 py-1 text-xs font-bold text-ink">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            POS Kasir &amp; Arus Kas
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-ink">
            Masuk Staf Warteg Pak Sanam
          </h1>
          <p className="mt-1 text-sm text-ink-soft">
            Jalan BDN 1, Cilandak Barat · Gunakan akun{" "}
            <strong className="text-ink">Owner</strong> atau{" "}
            <strong className="text-ink">Kasir</strong> terdaftar.
          </p>
        </div>

        <div className="mt-5">
          <LoginForm nextPath={params.next} initialWarning={initialWarning} />
        </div>
      </div>
    </div>
  );
}
