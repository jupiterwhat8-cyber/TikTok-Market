"use client";

import { ArrowDownLeft, ArrowUpRight, BadgeDollarSign, CircleDollarSign, History } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type WalletPayload = { ledger: { id: string; type: string; amountCents: number; description: string; createdAt: string }[]; deposits: { id: string; amountCents: number; status: string; createdAt: string }[]; withdrawals: { id: string; amountCents: number; status: string; createdAt: string }[] };
type Order = { id: string; status: string; baseCents: number; quantity: number; profitPercent: number; createdAt: string; completedAt: string | null; product: { name: string } };
type RecordRow = { id: string; type: string; title: string; amount: number; status: string; date: string };
const fmt = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const tabs = ["ALL", "Deposit", "Withdraw", "Incoming Orders", "Completed & Profit"];

export default function RecordsPage() {
  const [selected, setSelected] = useState("ALL");
  const [wallet, setWallet] = useState<WalletPayload | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([fetch("/api/wallet").then((response) => response.json()), fetch("/api/orders").then((response) => response.json())])
      .then(([walletData, orderData]) => { if (walletData.error) throw new Error(walletData.error); setWallet(walletData); setOrders(orderData.orders ?? []); })
      .catch((reason) => setError(reason.message));
  }, []);
  const rows = useMemo(() => {
    const records: RecordRow[] = [
      ...(wallet?.ledger ?? []).map((item) => ({ id: item.id, type: item.type, title: item.description, amount: item.amountCents, status: "Posted", date: item.createdAt })),
      ...(wallet?.deposits ?? []).map((item) => ({ id: item.id, type: "DEPOSIT", title: "Deposit request", amount: item.amountCents, status: item.status, date: item.createdAt })),
      ...(wallet?.withdrawals ?? []).map((item) => ({ id: item.id, type: "WITHDRAW", title: "Withdrawal request", amount: -item.amountCents, status: item.status, date: item.createdAt })),
      ...orders.map((order) => ({ id: order.id, type: order.status === "COMPLETED" ? "PROFIT" : "ORDER", title: order.product.name, amount: order.status === "COMPLETED" ? Math.round(order.baseCents * order.quantity * order.profitPercent / 100) : order.baseCents * order.quantity, status: order.status, date: order.completedAt ?? order.createdAt })),
    ];
    return records.filter((row) => {
      if (selected === "ALL") return true;
      if (selected === "Deposit") return row.type === "DEPOSIT";
      if (selected === "Withdraw") return row.type === "WITHDRAW";
      if (selected === "Incoming Orders") return row.type === "ORDER";
      return row.type === "PROFIT" || row.type === "ORDER_RELEASE";
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [wallet, orders, selected]);
  return (
    <div className="mx-auto max-w-[1100px]">
      <div className="mb-6"><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Activity</p><h1 className="mt-1 text-2xl font-extrabold">Records</h1><p className="mt-1 text-sm text-[#7b808a]">A clear view of your wallet and order activity.</p></div>
      {error && <p className="mb-4 rounded-xl bg-[#fff1f2] p-3 text-sm text-[#dc2626]">{error}</p>}
      <div className="market-scrollbar mb-4 flex gap-2 overflow-auto pb-1">{tabs.map((tab) => <button key={tab} onClick={() => setSelected(tab)} className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold ${selected === tab ? "bg-[#17191f] text-white" : "border border-[#e8eaed] bg-white text-[#747984]"}`}>{tab}</button>)}</div>
      <section className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white">
        <div className="grid grid-cols-[1fr_auto] border-b border-[#eceef1] px-4 py-3 text-[10px] font-bold uppercase tracking-wide text-[#999da5] sm:grid-cols-[1fr_150px_135px]"><span>Activity</span><span className="hidden sm:block">Date</span><span className="text-right">Amount / status</span></div>
        {rows.map((row) => {
          const Icon = row.type === "DEPOSIT" ? ArrowDownLeft : row.type === "WITHDRAW" ? ArrowUpRight : row.type.includes("PROFIT") || row.type === "ORDER_RELEASE" ? BadgeDollarSign : CircleDollarSign;
          return <div key={`${row.type}-${row.id}`} className="grid grid-cols-[1fr_auto] items-center border-b border-[#f1f2f4] px-4 py-3.5 last:border-0 sm:grid-cols-[1fr_150px_135px]">
            <div className="flex min-w-0 items-center gap-3"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${row.amount < 0 ? "bg-[#fff2f4] text-[#ed3354]" : "bg-[#eefaf5] text-[#07875d]"}`}><Icon size={17} /></span><div className="min-w-0"><p className="truncate text-xs font-bold">{row.title}</p><p className="mt-1 text-[10px] text-[#969aa2]">{row.type.replaceAll("_", " ")}</p></div></div>
            <span className="hidden text-[11px] text-[#858a93] sm:block">{new Date(row.date).toLocaleString()}</span>
            <span className="text-right"><strong className={`block text-xs ${row.amount < 0 ? "text-[#e0445e]" : "text-[#07875d]"}`}>{row.amount < 0 ? "−" : "+"}{fmt(Math.abs(row.amount))}</strong><small className="mt-1 block text-[9px] font-semibold uppercase text-[#9499a2]">{row.status}</small></span>
          </div>;
        })}
        {!rows.length && <div className="py-16 text-center"><History size={24} className="mx-auto text-[#a2a6ad]" /><p className="mt-3 text-sm font-semibold">No activity to show</p><p className="mt-1 text-xs text-[#8c9199]">Wallet transactions and order updates will appear here.</p></div>}
      </section>
    </div>
  );
}
