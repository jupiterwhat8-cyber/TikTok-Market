"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Boxes, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ identifier, password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      router.push(data.user.role === "SUPER_ADMIN" ? "/admin" : "/");
      router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to sign in."); }
    finally { setBusy(false); }
  };
  return (
    <div className="mx-auto grid min-h-[calc(100vh-160px)] max-w-[980px] items-center gap-8 md:grid-cols-[1.05fr_.95fr]">
      <div className="hidden rounded-[28px] bg-[#17191f] p-10 text-white md:block">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[#fe2c55]"><Boxes size={25} /></div>
        <p className="mt-10 text-xs font-bold uppercase tracking-[.18em] text-[#25f4ee]">Seller workspace</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight">Your next chapter starts here.</h1>
        <p className="mt-4 max-w-sm text-sm leading-6 text-white/60">Discover the product pool, bring your storefront to life, and keep every order in one place.</p>
        <div className="mt-10 flex items-center gap-2 text-sm text-white/70"><ShieldCheck size={17} className="text-[#25f4ee]" />Secure account access</div>
      </div>
      <div className="mx-auto w-full max-w-[430px] rounded-[26px] border border-[#eceef1] bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7 md:hidden"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#17191f] text-white"><Boxes size={22} /></span></div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-[#fe2c55]">Welcome back</p>
        <h2 className="mt-2 text-[26px] font-extrabold tracking-tight">Sign in to your account</h2>
        <p className="mt-2 text-sm text-[#80858e]">Enter your email or phone number to continue.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <label className="block text-xs font-semibold text-[#4c515a]">Phone number or email
            <input autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} className={`mt-2 h-12 w-full rounded-xl border bg-white px-3 text-sm outline-none transition focus:border-[#17191f] ${error ? "border-[#ef4444]" : "border-[#e5e7eb]"}`} placeholder="name@example.com or +95..." required />
          </label>
          <label className="block text-xs font-semibold text-[#4c515a]">Password
            <span className={`mt-2 flex h-12 items-center rounded-xl border pr-3 focus-within:border-[#17191f] ${error ? "border-[#ef4444]" : "border-[#e5e7eb]"}`}>
              <input autoComplete="current-password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} className="h-full w-full rounded-xl bg-transparent px-3 text-sm outline-none" placeholder="Enter your password" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="text-[#858a93]">{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </span>
          </label>
          {error && <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-xs font-medium text-[#dc2626]">{error}</p>}
          <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#fe2c55] text-sm font-bold text-white transition hover:bg-[#e9244b] disabled:opacity-60">{busy ? "Signing in..." : "Sign in"}<ArrowRight size={16} /></button>
        </form>
        <p className="mt-6 text-center text-sm text-[#7b808a]">New to Tiktok Market? <Link href="/register" className="font-bold text-[#e9274d]">Create account</Link></p>
        <div className="mt-6 border-t border-[#f0f1f3] pt-5 text-center text-[11px] leading-5 text-[#999da5]">Admin access uses the pre-seeded Super Admin account.</div>
      </div>
    </div>
  );
}
