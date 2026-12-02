const products = [
  { name: "Nova X Pro Smartphone", category: "Electronics", price: "$899", image: "photo-1511707171634-5f897ff02aa9", badge: "Bestseller" },
  { name: "Aero ANC Wireless Headphones", category: "Electronics", price: "$129", image: "photo-1505740420928-5e560c06d30e", badge: "Top rated" },
  { name: "Smart Fitness Watch", category: "Watches", price: "$89", image: "photo-1523275335684-37898b6baf30", badge: "Popular" },
  { name: "Everyday Canvas Backpack", category: "Bags", price: "$49", image: "photo-1553062407-98eeb64c6a62", badge: "Bestseller" },
  { name: "Hydrating Skin Care Set", category: "Beauty", price: "$39", image: "photo-1608248543803-ba4f8c70ae0b", badge: "New" },
  { name: "Ceramic Air Fryer 6L", category: "Home Appliances", price: "$129", image: "photo-1585515656973-4f2eadef8bce", badge: "Warehouse pick" },
  { name: "ProBook 14 Laptop", category: "Electronics", price: "$1,299", image: "photo-1496181133206-80ce9b88a853", badge: "Premium" },
  { name: "Classic Chronograph Watch", category: "Watches", price: "$189", image: "photo-1524805444758-089113d48a6d", badge: "New" },
];

export default function PagesShowcase() {
  return (
    <main className="min-h-screen bg-[#f7f8fa] text-[#17191f]">
      <header className="border-b border-[#eceef1] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="#top" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#17191f] text-white">t</span>
            tiktok <span className="text-[#fe2c55]">market</span>
          </a>
          <span className="rounded-full bg-[#f2f3f5] px-3 py-1.5 text-[11px] font-semibold text-[#6e737d]">Marketplace preview</span>
        </div>
      </header>
      <div id="top" className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">
        <section className="relative overflow-hidden rounded-[26px] bg-[#17191f] px-6 py-10 text-white sm:px-12 sm:py-14">
          <div className="absolute -right-12 -top-20 h-80 w-80 rounded-full bg-[#fe2c55]/25 blur-3xl" />
          <div className="relative max-w-2xl">
            <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/80">A curated warehouse for independent sellers</span>
            <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">Find your next <span className="text-[#ff5576]">best seller.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-white/65 sm:text-base">Discover a selection of products across electronics, watches, bags, beauty, and home. Explore the public marketplace preview below.</p>
            <a href="#warehouse" className="mt-7 inline-flex rounded-xl bg-[#fe2c55] px-5 py-3 text-sm font-bold text-white">Explore the warehouse ↓</a>
          </div>
        </section>
        <section id="warehouse" className="pt-9 sm:pt-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#fe2c55]">The warehouse</p><h2 className="mt-1 text-2xl font-extrabold tracking-tight">Featured products</h2><p className="mt-1 text-sm text-[#7c818a]">A sample of the products available in the full seller platform</p></div>
            <span className="text-xs font-semibold text-[#838791]">36 products in the full catalog</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products.map((product) => <article key={product.name} className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white">
              <div className="relative aspect-[1.12/1] bg-[#f1f2f4]">
                <img src={`https://images.unsplash.com/${product.image}?auto=format&fit=crop&w=700&q=80`} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-md bg-white/95 px-2 py-1 text-[9px] font-bold">{product.badge}</span>
              </div>
              <div className="p-3 sm:p-4"><p className="text-[9px] font-semibold uppercase tracking-wide text-[#8b9099]">{product.category}</p><h3 className="mt-1.5 min-h-10 text-xs font-bold leading-5 sm:text-sm">{product.name}</h3><p className="mt-2 text-base font-extrabold">{product.price}</p></div>
            </article>)}
          </div>
        </section>
        <aside className="mt-8 rounded-2xl border border-[#f2dfb6] bg-[#fff9eb] p-4 text-xs leading-5 text-[#765b24] sm:p-5">
          This GitHub Pages site is a static catalog preview. Registration, seller accounts, chat, uploads, wallet, orders, and admin tools require the full Node.js application and its SQLite database.
        </aside>
        <footer className="py-8 text-center text-[11px] text-[#92969d]">Tiktok Market · Marketplace preview</footer>
      </div>
    </main>
  );
}
