"use client";

import Link from "next/link";
import { BadgeCheck, Camera, Package, Plus, Store } from "lucide-react";
import { ChangeEvent, useEffect, useState } from "react";
import { CatalogProduct, money, ProductCard } from "@/components/product-card";

type ShopData = { account: { shopName: string; identifier: string; location: string; status: string; avatarUrl: string | null }; imports: { id: string; sellingCents: number; product: CatalogProduct }[] };

export default function ShopPage() {
  const [data, setData] = useState<ShopData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/shop").then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error); setData(result); }).catch((reason) => setError(reason.message)); }, []);
  const uploadAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData(); form.append("file", file);
    try {
      const upload = await fetch("/api/upload", { method: "POST", body: form }).then((response) => response.json());
      const result = await fetch("/api/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ avatarUrl: upload.url }) }).then((response) => response.json());
      if (result.error) throw new Error(result.error);
      if (data) setData({ ...data, account: { ...data.account, avatarUrl: result.account.avatarUrl } });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update avatar."); }
  };
  if (error && !data) return <div className="rounded-2xl bg-white p-8 text-sm">{error} <Link href="/login" className="font-bold text-[#fe2c55]">Sign in</Link></div>;
  if (!data) return <p className="text-sm text-[#7b808a]">Loading your shop...</p>;
  return (
    <div className="mx-auto max-w-[1250px]">
      <div className="mb-5 flex items-center justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Your storefront</p><h1 className="mt-1 text-2xl font-extrabold">My Shop</h1></div><Link href="/" className="flex items-center gap-2 rounded-xl bg-[#17191f] px-4 py-2.5 text-xs font-bold text-white"><Plus size={15} />Browse products</Link></div>
      <section className="relative overflow-hidden rounded-[24px] bg-[#17191f] p-5 text-white sm:p-7">
        <div className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-[#fe2c55]/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-4">
          <label className="group relative grid h-[76px] w-[76px] cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-white/30 bg-white/10">
            {data.account.avatarUrl ? <img src={data.account.avatarUrl} alt="Shop profile" className="h-full w-full object-cover" /> : <Store size={29} />}
            <span className="absolute inset-0 hidden items-center justify-center bg-black/50 group-hover:flex"><Camera size={19} /></span><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadAvatar} />
          </label>
          <div className="min-w-[220px] flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-extrabold">{data.account.shopName}</h2>{data.account.status === "APPROVED" && <span title="Verified seller" className="grid h-5 w-5 place-items-center rounded-full bg-[#1688ff] text-white"><BadgeCheck size={14} /></span>}</div><p className="mt-1 text-xs text-white/60">{data.account.location} · {data.account.identifier}</p><p className="mt-2 text-[11px] text-white/65">{data.account.status === "APPROVED" ? "Verified seller account" : "Your shop is under review. Catalog access is enabled while approval is pending."}</p></div>
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center"><p className="text-xl font-extrabold">{data.imports.length}</p><p className="text-[10px] text-white/55">Products</p></div>
        </div>
      </section>
      {error && <p className="mt-3 text-sm text-[#dc2626]">{error}</p>}
      <div className="mb-4 mt-7 flex items-end justify-between"><div><h2 className="text-lg font-extrabold">Your products</h2><p className="mt-1 text-xs text-[#81858d]">Products you&apos;ve imported from the warehouse</p></div></div>
      {data.imports.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">{data.imports.map(({ id, product, sellingCents }) => <div key={id}><ProductCard product={product} /><p className="mt-2 flex items-center justify-between px-1 text-[11px] text-[#787d86]"><span className="flex items-center gap-1"><Package size={13} />Selling price</span><strong className="text-[#17191f]">{money(sellingCents)}</strong></p></div>)}</div> : <div className="rounded-2xl border border-dashed border-[#d6d9df] bg-white py-16 text-center"><Package size={25} className="mx-auto text-[#a2a6ad]" /><p className="mt-3 text-sm font-semibold">Your shop is ready for its first product</p><Link href="/" className="mt-3 inline-block text-xs font-bold text-[#fe2c55]">Explore the warehouse →</Link></div>}
    </div>
  );
}
