"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LockKeyhole, LogIn } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

function sanitizeRedirectTarget(rawNext: string | undefined): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/menu";
  }
  return rawNext === "/login" ? "/menu" : rawNext;
}

export function LoginForm({
  nextPath,
  initialWarning,
}: {
  nextPath?: string;
  initialWarning?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialWarning ?? null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setErrorMsg("Email staf dan kata sandi wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error || !data.user) {
        setErrorMsg("Email atau kata sandi salah. Silakan periksa kembali.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("staff_profiles")
        .select("role, aktif")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError || !profile || !profile.aktif) {
        await supabase.auth.signOut();
        setErrorMsg(
          "Akun belum terdaftar sebagai staf aktif Warteg Pak Sanam."
        );
        return;
      }

      const destination = sanitizeRedirectTarget(nextPath);
      router.replace(destination);
      router.refresh();
    } catch {
      setErrorMsg("Terjadi kendala koneksi ke server autentikasi. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMsg ? (
        <div
          role="alert"
          className="rounded-[6px] border border-bad/30 bg-bad-bg px-3.5 py-2.5 text-sm font-medium text-bad"
        >
          {errorMsg}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="staff-email"
          className="block text-sm font-semibold text-ink"
        >
          Email Staf
        </label>
        <input
          id="staff-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="contoh: kasir@wartegpaksanam.id"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
          className="mt-1.5 min-h-[44px] w-full rounded-[6px] border border-edge bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-soft/60 disabled:bg-sand"
        />
      </div>

      <div>
        <label
          htmlFor="staff-password"
          className="block text-sm font-semibold text-ink"
        >
          Kata Sandi
        </label>
        <div className="relative mt-1.5">
          <input
            id="staff-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Masukkan kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            className="min-h-[44px] w-full rounded-[6px] border border-edge bg-paper py-2.5 pr-11 pl-3.5 text-sm text-ink placeholder:text-ink-soft/60 disabled:bg-sand"
          />
          <button
            type="button"
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[4px] text-ink-soft hover:bg-sand hover:text-ink"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[6px] bg-accent px-4 py-3 text-sm font-bold text-paper transition-colors hover:bg-accent-deep disabled:opacity-60"
      >
        <LogIn className="h-4 w-4" aria-hidden="true" />
        {loading ? "Memverifikasi Sesi..." : "Masuk ke Sistem POS"}
      </button>

      <div className="nota-rule pt-3 text-xs text-ink-soft">
        <p className="flex items-center gap-1.5 font-medium text-ink">
          <LockKeyhole className="h-3.5 w-3.5 text-ok" aria-hidden="true" />
          Akses Tertutup Khusus Staf (Owner &amp; Kasir)
        </p>
        <p className="mt-1 leading-relaxed">
          Otorisasi peran ditegakkan di server dan kebijakan{" "}
          <em>Row Level Security</em>{" "}PostgreSQL.
        </p>
      </div>
    </form>
  );
}
