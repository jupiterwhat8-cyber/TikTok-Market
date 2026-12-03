"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { CatalogProduct, ProductCard } from "@/components/product-card";
import { useLanguage } from "@/components/language-provider";

const categories = ["All", "Electronics", "Watches", "Bags", "Beauty", "Home Appliances"];

export default function HomePage() {
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const { t } = useLanguage();
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), category, q: query });
    setLoading(true);
    fetch(`/api/products?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setProducts((current) => page === 1 ? data.products : [...current, ...data.products]);
        setTotal(data.pagination.total);
        setNotice("");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setNotice(error instanceof Error ? error.message : "Catalog could not be loaded. Please refresh.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [category, page, query]);
  const changeCategory = (value: string) => {
    setCategory(value);
    setPage(1);
    setProducts([]);
  };
  const changeQuery = (value: string) => {
    setQuery(value);
    setPage(1);
    setProducts([]);
  };
  const importProduct = async (product: CatalogProduct) => {
    const response = await fetch(`/api/products/${product.slug}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "import" }) });
    const result = await response.json();
    setNotice(response.ok ? `${product.name} added to your shop.` : result.error || "Sign in and get approval to import products.");
    window.setTimeout(() => setNotice(""), 3200);
  };

  return (
    <div className="mx-auto max-w-[1380px]">
      <section className="relative mb-8 overflow-hidden rounded-[26px] bg-[#17191f] px-6 py-8 text-white sm:px-10 sm:py-11">
        <div className="absolute -right-10 -top-20 h-72 w-72 rounded-full bg-[#fe2c55]/25 blur-3xl" />
        <div className="absolute right-[20%] top-12 h-36 w-36 rounded-full bg-[#25f4ee]/10 blur-3xl" />
        <div className="relative max-w-[690px]">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/85"><Sparkles size={13} className="text-[#25f4ee]" />Curated products. Your storefront.</div>
          <h1 className="max-w-[580px] text-[34px] font-extrabold leading-[1.12] tracking-tight sm:text-[48px]">Find your next <span className="text-[#ff5576]">best seller.</span></h1>
          <p className="mt-3 max-w-[490px] text-sm leading-6 text-white/65 sm:text-[15px]">Explore a thoughtfully selected catalog and import products into your shop in one click.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#warehouse" className="inline-flex items-center gap-2 rounded-xl bg-[#fe2c55] px-4 py-3 text-sm font-bold text-white hover:bg-[#e9234b]">Explore warehouse <ArrowRight size={16} /></a>
            <Link href="/shop" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">Open my shop <ArrowUpRight size={16} /></Link>
          </div>
        </div>
        <div className="relative mt-8 flex gap-6 border-t border-white/10 pt-5 text-xs text-white/60 sm:absolute sm:bottom-9 sm:right-9 sm:mt-0 sm:border-0 sm:pt-0">
          <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-[#25f4ee]" />Trusted product pool</span><span>Free product imports</span>
        </div>
      </section>

      <section id="warehouse">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#fe2c55]">The warehouse</p><h2 className="mt-1 text-[23px] font-extrabold tracking-tight">Popular products</h2><p className="mt-1 text-[13px] text-[#7c818a]">Explore {total.toLocaleString()} picks ready for your storefront</p></div>
          <label className="flex h-10 w-full items-center gap-2 rounded-xl border border-[#e9ebee] bg-white px-3 sm:w-[260px]"><Search size={16} className="text-[#8b9098]" /><input value={query} onChange={(event) => changeQuery(event.target.value)} placeholder={t("Search")} className="w-full bg-transparent text-xs outline-none" /></label>
        </div>
        <div className="market-scrollbar mb-5 flex gap-2 overflow-auto pb-1">
          {categories.map((item) => <button key={item} onClick={() => changeCategory(item)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${category === item ? "bg-[#17191f] text-white" : "border border-[#e9ebee] bg-white text-[#777c85] hover:border-[#c5c8ce]"}`}>{item}</button>)}
        </div>
        {notice && <div role="status" className="mb-4 rounded-xl border border-[#d1ebe1] bg-[#effaf5] px-4 py-3 text-sm font-medium text-[#08734f]">{notice}</div>}
        {products.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">{products.map((product) => <ProductCard key={product.id} product={product} onImport={importProduct} />)}</div> : !loading && <div className="rounded-2xl border border-dashed border-[#d9dce1] bg-white py-16 text-center text-sm text-[#858a93]">No products match your search.</div>}
        {loading && <p className="py-5 text-center text-xs text-[#858a93]">Loading products...</p>}
        {!loading && page * 24 < total && <div className="py-7 text-center"><button onClick={() => setPage((current) => current + 1)} className="rounded-xl border border-[#e2e4e8] bg-white px-5 py-3 text-xs font-bold hover:bg-[#f4f5f6]">Load more products</button></div>}
      </section>
    </div>
  );
}
