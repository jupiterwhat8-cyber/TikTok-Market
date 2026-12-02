"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Boxes, Check, ChevronDown, ImagePlus } from "lucide-react";
import { ChangeEvent, FormEvent, useState } from "react";

const countries = [
  { code: "+95", flag: "🇲🇲", name: "Myanmar" }, { code: "+856", flag: "🇱🇦", name: "Laos" },
  { code: "+66", flag: "🇹🇭", name: "Thailand" }, { code: "+1", flag: "🇺🇸", name: "United States" },
  { code: "+84", flag: "🇻🇳", name: "Vietnam" }, { code: "+86", flag: "🇨🇳", name: "China" },
  { code: "+81", flag: "🇯🇵", name: "Japan" }, { code: "+82", flag: "🇰🇷", name: "South Korea" },
  { code: "+91", flag: "🇮🇳", name: "India" }, { code: "+44", flag: "🇬🇧", name: "United Kingdom" },
  { code: "+33", flag: "🇫🇷", name: "France" }, { code: "+34", flag: "🇪🇸", name: "Spain" },
  { code: "+7", flag: "🇷🇺", name: "Russia" }, { code: "+61", flag: "🇦🇺", name: "Australia" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ shopName: "", contact: "", password: "", location: "", inviteCode: "" });
  const [country, setCountry] = useState(countries[0]);
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [frontPreview, setFrontPreview] = useState("");
  const [backPreview, setBackPreview] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const updateContact = (value: string) => {
    const match = countries.slice().sort((a, b) => b.code.length - a.code.length).find((item) => value.startsWith(item.code));
    if (match) setCountry(match);
    else if (value.startsWith("09")) setCountry(countries[0]);
    setForm({ ...form, contact: value });
  };
  const upload = async (file: File) => {
    const payload = new FormData();
    payload.append("file", file);
    payload.append("purpose", "registration-kyc");
    const response = await fetch("/api/upload", { method: "POST", body: payload });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result.url as string;
  };
  const chooseImage = (side: "front" | "back") => (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setError("Choose a photo under 5 MB."); return; }
    if (side === "front") { setFront(file); setFrontPreview(URL.createObjectURL(file)); }
    else { setBack(file); setBackPreview(URL.createObjectURL(file)); }
    setError("");
  };
  const normalizedContact = () => {
    const raw = form.contact.trim();
    if (raw.includes("@")) return raw.toLowerCase();
    if (raw.startsWith("+")) return raw.replace(/[^\d+]/g, "");
    const digits = raw.replace(/\D/g, "");
    return `${country.code}${digits.startsWith("0") ? digits.slice(1) : digits}`;
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (!front || !back) { setError("Upload both sides of your ID card to continue."); return; }
    if (!agreed) { setError("Please accept the Terms of Service and Privacy Policy."); return; }
    setBusy(true);
    try {
      const [idFrontUrl, idBackUrl] = await Promise.all([upload(front), upload(back)]);
      const response = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shopName: form.shopName, identifier: normalizedContact(), password: form.password, location: form.location, inviteCode: form.inviteCode, idFrontUrl, idBackUrl, agreed }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      router.push("/"); router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Registration could not be completed."); }
    finally { setBusy(false); }
  };
  const uploadCard = (side: "front" | "back", preview: string, handler: (event: ChangeEvent<HTMLInputElement>) => void) => (
    <label className="relative flex aspect-[1.58/1] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#d6d9df] bg-[#fafbfc] text-center hover:border-[#fe2c55]">
      {preview ? <img src={preview} alt={`${side} of ID preview`} className="absolute inset-0 h-full w-full object-cover" /> : <><ImagePlus size={21} className="text-[#a5a9b0]" /><span className="mt-2 text-xs font-semibold capitalize text-[#656a74]">{side} of ID card</span><span className="mt-1 text-[10px] text-[#9a9ea6]">JPEG, PNG or WebP · max 5 MB</span></>}
      <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handler} />
    </label>
  );
  return (
    <div className="mx-auto max-w-[810px] rounded-[26px] border border-[#eceef1] bg-white p-5 shadow-sm sm:p-8">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#17191f] text-white"><Boxes size={20} /></span><div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#fe2c55]">Seller registration</p><h1 className="mt-0.5 text-xl font-extrabold">Create your account</h1></div></div>
      <p className="mt-3 text-sm text-[#7e838c]">Complete your shop details and KYC documents. Your account will be reviewed by our team.</p>
      <form onSubmit={submit} className="mt-7 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[#4c515a]">Shop name<input required minLength={2} maxLength={80} value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#17191f]" placeholder="Your brand or shop name" /></label>
          <label className="text-xs font-semibold text-[#4c515a]">Phone number or email
            <span className="mt-2 flex h-11 rounded-xl border border-[#e5e7eb] focus-within:border-[#17191f]">
              {!form.contact.includes("@") && <span className="relative flex shrink-0 items-center gap-1 border-r border-[#eceef1] px-2.5 text-sm"><span>{country.flag}</span><select aria-label="Country calling code" value={country.code} onChange={(e) => setCountry(countries.find((item) => item.code === e.target.value) ?? countries[0])} className="max-w-[72px] appearance-none bg-transparent pr-3 text-[11px] outline-none">{countries.map((item) => <option key={item.code} value={item.code}>{item.code} {item.name}</option>)}</select><ChevronDown size={11} className="pointer-events-none absolute right-2" /></span>}
              <input required value={form.contact} onChange={(e) => updateContact(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-transparent px-3 text-sm outline-none" placeholder="09... or name@email.com" />
            </span>
            <span className="mt-1 block text-[10px] font-normal text-[#9a9ea6]">Typing 09 automatically selects Myanmar · +856 Laos · +66 Thailand</span>
          </label>
          <label className="text-xs font-semibold text-[#4c515a]">Password<input required type="password" minLength={8} maxLength={128} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#17191f]" placeholder="At least 8 characters" /></label>
          <label className="text-xs font-semibold text-[#4c515a]">Location / address<input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#17191f]" placeholder="City, region, country" /></label>
          <label className="text-xs font-semibold text-[#4c515a] sm:col-span-2">Invite code <span className="font-normal text-[#9a9ea6]">(optional)</span><input value={form.inviteCode} onChange={(e) => setForm({ ...form, inviteCode: e.target.value })} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#17191f]" placeholder="Enter invite code if you have one" /></label>
        </div>
        <div><p className="mb-2 text-xs font-semibold text-[#4c515a]">Identity verification <span className="font-normal text-[#9a9ea6]">· both sides required</span></p><div className="grid grid-cols-2 gap-3">{uploadCard("front", frontPreview, chooseImage("front"))}{uploadCard("back", backPreview, chooseImage("back"))}</div></div>
        <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-5 text-[#6d727c]">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-1 accent-[#fe2c55]" />
          <span>I agree to the <Link href="/terms" className="font-bold text-[#22252b] underline">Terms of Service</Link> and <Link href="/privacy" className="font-bold text-[#22252b] underline">Privacy Policy</Link>.</span>
        </label>
        {error && <p role="alert" className="rounded-lg bg-[#fff1f2] px-3 py-2 text-xs font-medium text-[#dc2626]">{error}</p>}
        <button disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#fe2c55] text-sm font-bold text-white hover:bg-[#e9244b] disabled:opacity-60">{busy ? "Creating account..." : "Create account"}{!busy && <ArrowRight size={16} />}</button>
      </form>
      <p className="mt-5 text-center text-sm text-[#7b808a]">Already registered? <Link href="/login" className="font-bold text-[#e9274d]">Sign in</Link></p>
    </div>
  );
}
