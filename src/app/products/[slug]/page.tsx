"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { ArrowLeft, Heart, ShieldCheck, ShoppingBag, ShoppingCart, Star } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { CatalogProduct, money } from "@/components/product-card";

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<(CatalogProduct & { specifications: Record<string, string>; variants: Record<string, string[]>; isFavorited: boolean; isLiked: boolean }) | null>(null);
  const [liked, setLiked] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [message, setMessage] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkout, setCheckout] = useState({ buyerName: "", deliveryLocation: "", quantity: 1, variant: "" });
  useEffect(() => {
    fetch(`/api/products/${slug}`).then((response) => response.json()).then((data) => {
      setProduct(data.product ?? null);
      setFavorite(Boolean(data.product?.isFavorited));
      setLiked(Boolean(data.product?.isLiked));
    }).catch(() => setMessage("Unable to load product."));
  }, [slug]);
  const action = async (name: string) => {
    if (!product) return;
    const response = await fetch(`/api/products/${product.slug}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: name }) });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error); return; }
    if (name === "import") setMessage("Product added to your shop.");
    if (name === "like") { setLiked(result.active); setProduct({ ...product, likeCount: result.likeCount }); }
    if (name === "favorite") { setFavorite(result.active); setMessage(result.active ? "Saved to your favorites." : "Removed from favorites."); }
    window.setTimeout(() => setMessage(""), 3000);
  };
  const placeOrder = async (event: FormEvent) => {
    event.preventDefault();
    if (!product) return;
    const response = await fetch(`/api/products/${product.slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "buy", ...checkout }),
    });
    const result = await response.json();
    if (!response.ok) { setMessage(result.error); return; }
    router.push("/orders");
  };
  if (!product) return <div className="rounded-2xl bg-white p-8 text-sm text-[#777]">{message || "Loading product..."}</div>;
  return (
    <div className="mx-auto max-w-[1050px]">
      <Link href="/" className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-[#777c85] hover:text-[#17191f]"><ArrowLeft size={15} />Back to warehouse</Link>
      {message && <div role="status" className="mb-4 rounded-xl border border-[#d1ebe1] bg-[#effaf5] px-4 py-3 text-sm text-[#08734f]">{message}</div>}
      <div className="grid gap-7 rounded-[24px] border border-[#eceef1] bg-white p-4 sm:p-7 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl bg-[#f3f4f6]"><img src={product.imageUrl} alt={product.name} className="aspect-square h-full w-full object-cover" />{product.badge && <span className="absolute left-4 top-4 rounded-md bg-white px-3 py-1.5 text-[10px] font-bold uppercase shadow-sm">{product.badge}</span>}</div>
        <div className="flex flex-col py-1 md:py-3">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[#848992]">{product.category}<span className="h-1 w-1 rounded-full bg-[#c4c7cc]" /><span className="flex items-center gap-1 text-[#8b7b52]"><Star size={12} className="fill-[#f2b74c] text-[#f2b74c]" />4.8 (128 reviews)</span></div>
          <h1 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight">{product.name}</h1>
          <div className="mt-4 flex items-center gap-3"><strong className="text-[27px]">{money(product.baseCents)}</strong>{product.compareAtCents && <span className="text-sm text-[#a2a5ab] line-through">{money(product.compareAtCents)}</span>}</div>
          <p className="mt-4 text-sm leading-6 text-[#70757f]">{product.description}</p>
          {product.imageSourceUrl && product.imagePhotographer && <p className="mt-3 text-[11px] text-[#858a93]">Illustrative photo by <a href={product.imageSourceUrl} target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2">{product.imagePhotographer}</a> on Unsplash · <a href="https://unsplash.com/license" target="_blank" rel="noreferrer" className="underline underline-offset-2">Unsplash License</a></p>}
          <div className="mt-5 rounded-xl bg-[#f8f9fa] p-4">
            <h2 className="text-xs font-bold">Product details</h2>
            <dl className="mt-3 space-y-2">{Object.entries(product.specifications ?? {}).map(([key, value]) => <div key={key} className="flex justify-between gap-3 border-b border-[#eaeced] pb-2 text-xs last:border-0 last:pb-0"><dt className="text-[#81858d]">{key}</dt><dd className="text-right font-semibold">{value}</dd></div>)}</dl>
          </div>
          <div className="mt-4 space-y-2">{Object.entries(product.variants ?? {}).map(([key, values]) => <p key={key} className="text-xs"><span className="font-bold">{key}: </span><span className="text-[#777c85]">{values.join(" · ")}</span></p>)}</div>
          <div className="mt-auto grid grid-cols-2 gap-2 pt-6">
            <button onClick={() => action("import")} className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-xl bg-[#fe2c55] text-sm font-bold text-white hover:bg-[#e9244b]"><ShoppingBag size={17} />Add to my shop</button>
            <button onClick={() => setCheckoutOpen(true)} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-[#e4e6e9] text-xs font-bold hover:bg-[#f8f9fa]"><ShoppingCart size={15} />Buy now</button>
            <button onClick={() => action("favorite")} className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-bold ${favorite ? "border-[#ffd1db] bg-[#fff3f5] text-[#e9274d]" : "border-[#e4e6e9] hover:bg-[#f8f9fa]"}`}><Heart size={15} className={favorite ? "fill-current" : ""} />{favorite ? "Favorited" : "Favorite"}</button>
            <button onClick={() => action("like")} className="col-span-2 flex items-center justify-center gap-2 py-2 text-xs font-semibold text-[#737882] hover:text-[#fe2c55]"><Heart size={15} className={liked ? "fill-[#fe2c55] text-[#fe2c55]" : ""} />Like · {product.likeCount}<span className="ml-1 inline-flex items-center gap-1 text-[#07875d]"><ShieldCheck size={13} />Verified warehouse</span></button>
          </div>
        </div>
      </div>
      {checkoutOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"><form onSubmit={placeOrder} className="w-full max-w-[430px] rounded-2xl bg-white p-5 shadow-2xl"><div className="mb-4 flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-wide text-[#fe2c55]">Checkout</p><h2 className="mt-1 text-lg font-extrabold">Place an order</h2></div><button type="button" onClick={() => setCheckoutOpen(false)} className="text-xs font-bold text-[#777c85]">Close</button></div><p className="mb-4 text-xs text-[#737882]">{product.name} · {money(product.baseCents)} per item</p><div className="space-y-3"><label className="block text-xs font-semibold">Buyer name<input required value={checkout.buyerName} onChange={(e) => setCheckout({ ...checkout, buyerName: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-[#e5e7eb] px-3 text-xs" /></label><label className="block text-xs font-semibold">Delivery location<input required value={checkout.deliveryLocation} onChange={(e) => setCheckout({ ...checkout, deliveryLocation: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-[#e5e7eb] px-3 text-xs" /></label><div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold">Quantity<input required type="number" min="1" max="10000" value={checkout.quantity} onChange={(e) => setCheckout({ ...checkout, quantity: Number(e.target.value) })} className="mt-1.5 h-10 w-full rounded-lg border border-[#e5e7eb] px-3 text-xs" /></label><label className="text-xs font-semibold">Variant<select value={checkout.variant} onChange={(e) => setCheckout({ ...checkout, variant: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 text-xs"><option value="">Standard</option>{Object.entries(product.variants ?? {}).flatMap(([key, values]) => values.map((value) => <option key={`${key}-${value}`} value={`${key}: ${value}`}>{key}: {value}</option>))}</select></label></div></div><p className="mt-3 rounded-lg bg-[#f7f8fa] p-3 text-[10px] leading-5 text-[#777c85]">This order will appear in your incoming orders. Available capital is checked when you confirm dispatch.</p><button className="mt-4 h-11 w-full rounded-xl bg-[#fe2c55] text-xs font-bold text-white">Create order</button></form></div>}
    </div>
  );
}
