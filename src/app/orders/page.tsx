"use client";

import Link from "next/link";
import { Clock3, PackageCheck, Truck } from "lucide-react";
import { useEffect, useState } from "react";

type Order = { id: string; status: string; quantity: number; buyerName: string; deliveryLocation: string; baseCents: number; profitPercent: number; durationSeconds: number; settlesAt: string | null; createdAt: string; product: { name: string; imageUrl: string } };
const currency = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
function countdown(date: string | null, now: number) {
  if (!date) return "—";
  const seconds = Math.max(0, Math.floor((new Date(date).getTime() - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const secs = seconds % 60;
  return days ? `${String(days).padStart(2, "0")}:${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}` : `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const load = () => fetch("/api/orders").then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error); setOrders(result.orders); }).catch((reason) => setError(reason.message));
  useEffect(() => { void load(); const polling = window.setInterval(() => { void load(); }, 12000); const clock = window.setInterval(() => setNow(Date.now()), 1000); return () => { clearInterval(polling); clearInterval(clock); }; }, []);
  const confirm = async (id: string) => {
    const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: id, action: "confirm" }) });
    const result = await response.json();
    if (!response.ok) { setError(result.error); return; }
    setError(""); void load();
  };
  const active = orders.filter((order) => ["INCOMING", "IN_PROGRESS"].includes(order.status));
  const finished = orders.filter((order) => !["INCOMING", "IN_PROGRESS"].includes(order.status));
  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-6 flex items-end justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Fulfillment</p><h1 className="mt-1 text-2xl font-extrabold">Orders</h1><p className="mt-1 text-sm text-[#7b808a]">Review new orders and track active settlement timers.</p></div><div className="rounded-xl bg-white px-4 py-3 text-center"><p className="text-xl font-extrabold">{active.length}</p><p className="text-[10px] text-[#828791]">Active</p></div></div>
      {error && <p className="mb-4 rounded-xl bg-[#fff1f2] px-4 py-3 text-sm text-[#dc2626]">{error} · <Link href="/login" className="font-bold underline">Sign in</Link></p>}
      <h2 className="mb-3 text-sm font-bold">Incoming & in progress</h2>
      <div className="space-y-3">{active.map((order) => {
        const total = order.baseCents * order.quantity;
        const isIncoming = order.status === "INCOMING";
        return <article key={order.id} className="rounded-2xl border border-[#eceef1] bg-white p-4 sm:p-5"><div className="flex flex-wrap gap-4">
          <img src={order.product.imageUrl} alt="" className="h-[78px] w-[78px] rounded-xl bg-[#f2f3f5] object-cover" />
          <div className="min-w-[180px] flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-bold">{order.product.name}</h3><span className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase ${isIncoming ? "bg-[#fff4df] text-[#ad6d00]" : "bg-[#e9f8f1] text-[#07875d]"}`}>{order.status.replace("_", " ")}</span></div><p className="mt-2 text-xs text-[#747984]">Buyer: {order.buyerName} · Qty {order.quantity}</p><p className="mt-1 text-xs text-[#92969d]">{order.deliveryLocation}</p><p className="mt-2 text-xs font-semibold">Capital {currency(total)} <span className="ml-1 font-normal text-[#07875d]">+ {order.profitPercent}% projected margin</span></p></div>
          {isIncoming ? <button onClick={() => void confirm(order.id)} className="h-10 self-center rounded-xl bg-[#17191f] px-4 text-xs font-bold text-white hover:bg-[#34363d]"><Truck size={14} className="mr-1.5 inline" />Confirm & dispatch</button> : <div className="min-w-[135px] self-center rounded-xl bg-[#f5f7f8] px-4 py-2.5 text-center"><p className="flex items-center justify-center gap-1 text-[10px] font-semibold text-[#7a8089]"><Clock3 size={12} />Settlement countdown</p><p className="mt-1 font-mono text-lg font-bold tabular-nums">{countdown(order.settlesAt, now)}</p></div>}
        </div></article>;
      })}{active.length === 0 && <div className="rounded-2xl border border-dashed border-[#d9dce1] bg-white py-12 text-center"><PackageCheck size={25} className="mx-auto text-[#a4a8af]" /><p className="mt-2 text-sm font-semibold">No active orders right now</p><p className="mt-1 text-xs text-[#858a93]">New orders will show here as soon as they&apos;re dispatched.</p></div>}</div>
      <h2 className="mb-3 mt-8 text-sm font-bold">Order history</h2>
      <div className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white">{finished.length ? finished.map((order) => <div key={order.id} className="flex items-center gap-3 border-b border-[#f0f1f3] p-4 last:border-0"><img src={order.product.imageUrl} alt="" className="h-11 w-11 rounded-lg object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{order.product.name}</p><p className="mt-1 text-[10px] text-[#858a93]">{new Date(order.createdAt).toLocaleDateString()} · {order.buyerName}</p></div><span className="text-xs font-bold text-[#07875d]">{order.status}</span></div>) : <p className="p-6 text-center text-xs text-[#92969d]">Completed orders will be listed here.</p>}</div>
    </div>
  );
}
