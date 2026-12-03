import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { useState } from "react";

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  imageSourceUrl: string | null;
  imagePhotographer: string | null;
  baseCents: number;
  compareAtCents: number | null;
  badge: string | null;
  likeCount: number;
  isFavorited?: boolean;
};

export function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function ProductCard({ product, onImport }: { product: CatalogProduct; onImport?: (product: CatalogProduct) => void }) {
  const [favorite, setFavorite] = useState(product.isFavorited ?? false);
  const toggleFavorite = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const response = await fetch(`/api/products/${product.slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "favorite" }),
    });
    const result = await response.json();
    if (response.ok) setFavorite(result.active);
  };
  return (
    <article className="group overflow-hidden rounded-2xl border border-[#eceef1] bg-white transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/[.05]">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[1.12/1] overflow-hidden bg-[#f2f3f5]">
        <img src={product.imageUrl} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        {product.badge && <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-[#30333a] shadow-sm">{product.badge}</span>}
        <button type="button" onClick={toggleFavorite} aria-label="Add to favorites" className={`absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 hover:text-[#fe2c55] ${favorite ? "text-[#fe2c55]" : "text-[#626771]"}`}><Heart size={16} className={favorite ? "fill-current" : ""} /></button>
      </Link>
      <div className="p-3.5">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wide text-[#8b9099]"><span>{product.category}</span><span className="flex items-center gap-1 text-[#81858d]"><Star size={11} className="fill-[#f4ad30] text-[#f4ad30]" />4.8</span></div>
        <Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-10 text-[13px] font-bold leading-5 text-[#22252b] hover:text-[#fe2c55]">{product.name}</Link>
        <div className="mt-2 flex items-end gap-2">
          <span className="text-[16px] font-extrabold">{money(product.baseCents)}</span>
          {product.compareAtCents && <span className="pb-0.5 text-[11px] text-[#a1a5ad] line-through">{money(product.compareAtCents)}</span>}
        </div>
        {product.imageSourceUrl && product.imagePhotographer && <a href={product.imageSourceUrl} target="_blank" rel="noreferrer" className="mt-1 block truncate text-[9px] text-[#8b9099] underline underline-offset-2">Illustrative photo · {product.imagePhotographer}</a>}
        {onImport && <button onClick={() => onImport(product)} className="mt-3 w-full rounded-lg border border-[#ffd4dd] bg-[#fff5f7] py-2 text-xs font-bold text-[#e72b50] hover:bg-[#fe2c55] hover:text-white">Add to my shop</button>}
      </div>
    </article>
  );
}
