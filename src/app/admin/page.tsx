"use client";

import Link from "next/link";
import { BadgeCheck, Banknote, Check, Clock3, Headset, ImagePlus, LayoutDashboard, MessageCircle, PackageCheck, Plus, Send, ShieldCheck, Users, X } from "lucide-react";
import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";

type UserRow = { id: string; shopName: string; identifier: string; location: string; inviteCode: string | null; idFrontUrl: string | null; idBackUrl: string | null; status: string; availableCents: number; frozenCents: number; createdAt: string; _count: { imports: number; orders: number } };
type ProductImport = { product: { id: string; name: string; baseCents: number; variants: Record<string, string[]> } };
type OrderRow = { id: string; status: string; quantity: number; buyerName: string; baseCents: number; profitPercent: number; settlesAt: string | null; user: { shopName: string }; product: { name: string } };
type FinanceRow = { id: string; amountCents: number; status: string; receiptUrl?: string; payoutAccount?: string; createdAt: string; user: { shopName: string; identifier: string } };
type Thread = { id: string; user: { id: string; shopName: string; identifier: string; status: string }; messages: { id: string; body: string | null; imageUrl: string | null; senderRole: string | null; system: boolean; createdAt: string }[] };
type Tier = { id: string; minCents: number; maxCents: number; percent: number; durationSeconds: number };
type Payment = { bankName?: string; accountName?: string; accountNumber?: string; qrImageUrl?: string };
const fmt = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const nav = [{ id: "overview", label: "Overview", icon: LayoutDashboard }, { id: "users", label: "Users & KYC", icon: Users }, { id: "orders", label: "Orders", icon: PackageCheck }, { id: "finance", label: "Finance", icon: Banknote }, { id: "chat", label: "Customer service", icon: Headset }, { id: "settings", label: "Settings", icon: ShieldCheck }] as const;
type Section = typeof nav[number]["id"];

export default function AdminPage() {
  const [section, setSection] = useState<Section>("overview");
  const [stats, setStats] = useState({ userCount: 0, pendingCount: 0, orderCount: 0 });
  const [users, setUsers] = useState<UserRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [deposits, setDeposits] = useState<FinanceRow[]>([]);
  const [withdrawals, setWithdrawals] = useState<FinanceRow[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selectedThread, setSelectedThread] = useState("");
  const [message, setMessage] = useState("");
  const [chatImageUrl, setChatImageUrl] = useState("");
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [payment, setPayment] = useState<Payment>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [dispatchUsers, setDispatchUsers] = useState<UserRow[]>([]);
  const [imports, setImports] = useState<ProductImport[]>([]);
  const [dispatch, setDispatch] = useState({ userId: "", productId: "", variant: "", quantity: 1, buyerName: "", deliveryLocation: "", durationMinutes: "", profitPercent: "" });

  const load = useCallback(async (target: Section) => {
    try {
      const response = await fetch(`/api/admin?section=${target}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (target === "overview") { setStats(data.stats); setTiers(data.tiers); setPayment(data.paymentDetails ?? {}); }
      if (target === "users") setUsers(data.users);
      if (target === "orders") setOrders(data.orders);
      if (target === "finance") { setDeposits(data.deposits); setWithdrawals(data.withdrawals); }
      if (target === "chat") { setThreads(data.threads); setSelectedThread((current) => current || data.threads[0]?.id || ""); }
      if (target === "settings") { setTiers(data.tiers); setPayment(data.paymentDetails ?? {}); }
      setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Admin data unavailable."); }
  }, []);
  useEffect(() => { void load("overview"); }, [load]);
  useEffect(() => { if (section !== "overview") void load(section); }, [section, load]);
  useEffect(() => { if (section !== "chat") return; const timer = window.setInterval(() => { void load("chat"); }, 3000); return () => clearInterval(timer); }, [section, load]);
  const post = async (body: Record<string, unknown>) => {
    const response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    setNotice("Changes saved successfully.");
    setError("");
    window.setTimeout(() => setNotice(""), 3000);
  };
  const updateStatus = async (userId: string, status: string) => {
    try { await post({ action: "user-status", userId, status }); void load("users"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update user."); }
  };
  const showDispatch = async () => {
    const response = await fetch("/api/admin?section=users");
    const result = await response.json();
    if (!response.ok) { setError(result.error); return; }
    setDispatchUsers(result.users.filter((user: UserRow) => user.status === "APPROVED"));
    setDispatchOpen(true);
  };
  const chooseSeller = async (userId: string) => {
    setDispatch({ ...dispatch, userId, productId: "" });
    const response = await fetch(`/api/admin?section=imports&userId=${encodeURIComponent(userId)}`);
    const result = await response.json();
    if (!response.ok) { setError(result.error); return; }
    setImports(result.imports);
  };
  const submitDispatch = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await post({ action: "dispatch", userId: dispatch.userId, productId: dispatch.productId, variant: dispatch.variant, quantity: Number(dispatch.quantity), buyerName: dispatch.buyerName, deliveryLocation: dispatch.deliveryLocation, durationSeconds: dispatch.durationMinutes === "" ? null : Number(dispatch.durationMinutes) * 60, profitPercent: dispatch.profitPercent === "" ? null : Number(dispatch.profitPercent) });
      setDispatchOpen(false); setDispatch({ userId: "", productId: "", variant: "", quantity: 1, buyerName: "", deliveryLocation: "", durationMinutes: "", profitPercent: "" }); void load("orders");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Dispatch failed."); }
  };
  const review = async (action: "review-deposit" | "review-withdrawal", id: string, decision: "approve" | "reject") => {
    try { await post({ action, id, decision }); void load("finance"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Review failed."); }
  };
  const uploadQr = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData(); form.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) setError(result.error); else setPayment({ ...payment, qrImageUrl: result.url });
  };
  const saveSettings = async (event: FormEvent) => {
    event.preventDefault();
    try { await post({ action: "save-settings", ...payment }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Settings could not be saved."); }
  };
  const saveTiers = async () => {
    try { await post({ action: "save-tiers", tiers }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Tiers could not be saved."); }
  };
  const sendAdminMessage = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedThread || (!message.trim() && !chatImageUrl)) return;
    try { await post({ action: "admin-message", threadId: selectedThread, body: message, imageUrl: chatImageUrl }); setMessage(""); setChatImageUrl(""); void load("chat"); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Message failed."); }
  };
  const uploadChatImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData(); form.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) setError(result.error); else { setChatImageUrl(result.url); setError(""); }
  };

  const selectedProduct = imports.find((item) => item.product.id === dispatch.productId)?.product;
  return (
    <div className="mx-auto max-w-[1450px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]"><ShieldCheck size={13} />Control center</p><h1 className="mt-1 text-2xl font-extrabold">Admin dashboard</h1><p className="mt-1 text-xs text-[#7b808a]">Manage sellers, orders, financial requests, and support.</p></div><Link href="/" className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-xs font-bold">View marketplace</Link></header>
      {error && <div role="alert" className="mb-4 rounded-xl bg-[#fff1f2] px-4 py-3 text-xs font-medium text-[#dc2626]">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-xl bg-[#effaf5] px-4 py-3 text-xs font-medium text-[#08734f]">{notice}</div>}
      <div className="grid gap-5 lg:grid-cols-[210px_1fr]">
        <nav className="flex gap-1 overflow-auto rounded-2xl border border-[#eceef1] bg-white p-2 lg:block lg:h-fit lg:space-y-1">
          {nav.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => setSection(id)} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold lg:w-full ${section === id ? "bg-[#17191f] text-white" : "text-[#727781] hover:bg-[#f5f6f7]"}`}><Icon size={16} />{label}{id === "users" && stats.pendingCount > 0 && <span className="ml-auto rounded-full bg-[#fe2c55] px-1.5 py-0.5 text-[9px] text-white">{stats.pendingCount}</span>}</button>)}
        </nav>
        <div className="min-w-0">
          {section === "overview" && <div>
            <div className="grid gap-3 sm:grid-cols-3">{[{ label: "Registered sellers", value: stats.userCount, icon: Users, color: "text-[#6b59cf]" }, { label: "Pending approval", value: stats.pendingCount, icon: Clock3, color: "text-[#e59a25]" }, { label: "Total orders", value: stats.orderCount, icon: PackageCheck, color: "text-[#07875d]" }].map(({ label, value, icon: Icon, color }) => <div key={label} className="rounded-2xl border border-[#eceef1] bg-white p-5"><Icon size={18} className={color} /><p className="mt-4 text-2xl font-extrabold">{value}</p><p className="mt-1 text-xs text-[#838791]">{label}</p></div>)}</div>
            <div className="mt-5 rounded-2xl border border-[#eceef1] bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-extrabold">Quick actions</h2><p className="mt-1 text-xs text-[#838791]">Common seller and order operations</p></div><button onClick={() => void showDispatch()} className="flex items-center gap-2 rounded-xl bg-[#fe2c55] px-3.5 py-2.5 text-xs font-bold text-white"><Plus size={15} />Dispatch order</button></div><div className="mt-4 grid gap-2 sm:grid-cols-2"><button onClick={() => setSection("users")} className="flex items-center gap-3 rounded-xl bg-[#f7f8fa] p-4 text-left"><Users size={18} className="text-[#fe2c55]" /><span><b className="block text-xs">Review sellers</b><small className="mt-1 block text-[10px] text-[#888d96]">Check account status and submitted KYC</small></span></button><button onClick={() => setSection("chat")} className="flex items-center gap-3 rounded-xl bg-[#f7f8fa] p-4 text-left"><MessageCircle size={18} className="text-[#128b83]" /><span><b className="block text-xs">Open support inbox</b><small className="mt-1 block text-[10px] text-[#888d96]">Every new account starts with a thread</small></span></button></div></div>
          </div>}

          {section === "users" && <section className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white"><div className="flex items-center justify-between border-b border-[#eceef1] p-4"><div><h2 className="text-sm font-extrabold">User management & KYC</h2><p className="mt-1 text-[10px] text-[#858a93]">Credential secrets are hashed and never displayed.</p></div><button onClick={() => void load("users")} className="text-xs font-bold text-[#fe2c55]">Refresh</button></div><div className="overflow-auto"><table className="w-full min-w-[790px] text-left text-xs"><thead className="bg-[#f8f9fa] text-[10px] uppercase text-[#898e97]"><tr><th className="p-3">Seller</th><th className="p-3">KYC documents</th><th className="p-3">Wallet</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead><tbody>{users.map((user) => <tr key={user.id} className="border-t border-[#f0f1f3] align-top"><td className="p-3"><b>{user.shopName}</b><p className="mt-1 text-[10px] text-[#858a93]">{user.identifier}</p><p className="mt-1 text-[10px] text-[#858a93]">{user.location}</p><p className="mt-1 text-[9px] text-[#a1a5ac]">Invite: {user.inviteCode || "—"} · {user._count.imports} products · {user._count.orders} orders</p></td><td className="p-3"><div className="flex gap-2">{user.idFrontUrl && <a href={user.idFrontUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[#e9ebee] p-1.5 text-[10px] font-bold text-[#59606a]">Front</a>}{user.idBackUrl && <a href={user.idBackUrl} target="_blank" rel="noreferrer" className="rounded-lg border border-[#e9ebee] p-1.5 text-[10px] font-bold text-[#59606a]">Back</a>}</div></td><td className="p-3"><p>Available {fmt(user.availableCents)}</p><p className="mt-1 text-[#858a93]">Frozen {fmt(user.frozenCents)}</p></td><td className="p-3"><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${user.status === "APPROVED" ? "bg-[#eaf8f1] text-[#07875d]" : user.status === "PENDING" ? "bg-[#fff4df] text-[#ad6d00]" : "bg-[#fff0f2] text-[#dd3552]"}`}>{user.status}</span></td><td className="p-3"><div className="flex flex-wrap gap-1.5">{user.status !== "APPROVED" && <button onClick={() => void updateStatus(user.id, "APPROVED")} className="rounded-lg bg-[#07875d] px-2 py-1.5 text-[9px] font-bold text-white">Confirm</button>}{user.status !== "FROZEN" && <button onClick={() => void updateStatus(user.id, "FROZEN")} className="rounded-lg border border-[#e6e8eb] px-2 py-1.5 text-[9px] font-bold">Freeze</button>}{user.status !== "BANNED" && <button onClick={() => void updateStatus(user.id, "BANNED")} className="rounded-lg border border-[#ffd4dc] px-2 py-1.5 text-[9px] font-bold text-[#d83450]">Ban</button>}</div></td></tr>)}</tbody></table>{!users.length && <p className="p-8 text-center text-xs text-[#888d96]">No sellers registered.</p>}</div></section>}

          {section === "orders" && <section className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white"><div className="flex items-center justify-between border-b border-[#eceef1] p-4"><div><h2 className="text-sm font-extrabold">Order management</h2><p className="mt-1 text-[10px] text-[#858a93]">Dispatch to an imported product or force-complete an active order.</p></div><button onClick={() => void showDispatch()} className="flex items-center gap-1.5 rounded-lg bg-[#fe2c55] px-3 py-2 text-[10px] font-bold text-white"><Plus size={14} />Dispatch order</button></div><div className="overflow-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-[#f8f9fa] text-[10px] uppercase text-[#898e97]"><tr><th className="p-3">Seller / product</th><th className="p-3">Buyer</th><th className="p-3">Capital</th><th className="p-3">Settlement</th><th className="p-3">Action</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id} className="border-t border-[#f0f1f3]"><td className="p-3"><b>{order.user.shopName}</b><p className="mt-1 text-[10px] text-[#858a93]">{order.product.name} × {order.quantity}</p></td><td className="p-3">{order.buyerName}</td><td className="p-3">{fmt(order.baseCents * order.quantity)}<p className="mt-1 text-[10px] text-[#07875d]">+{order.profitPercent}% margin</p></td><td className="p-3"><span className="rounded-full bg-[#f2f3f5] px-2 py-1 text-[9px] font-bold">{order.status}</span>{order.settlesAt && <p className="mt-1 text-[9px] text-[#858a93]">{new Date(order.settlesAt).toLocaleString()}</p>}</td><td className="p-3">{order.status === "IN_PROGRESS" && <button onClick={async () => { try { await post({ action: "force-complete", orderId: order.id }); void load("orders"); } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to complete order."); } }} className="rounded-lg bg-[#17191f] px-2.5 py-1.5 text-[9px] font-bold text-white">Force complete</button>}</td></tr>)}</tbody></table>{!orders.length && <p className="p-8 text-center text-xs text-[#888d96]">No orders yet.</p>}</div></section>}

          {section === "finance" && <div className="space-y-4">{([[deposits, "Deposit requests", "review-deposit"], [withdrawals, "Withdrawal requests", "review-withdrawal"]] as const).map(([list, title, action]) => <section key={title} className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white"><h2 className="border-b border-[#eceef1] p-4 text-sm font-extrabold">{title}</h2><div className="divide-y divide-[#f0f1f3]">{list.map((item) => <div key={item.id} className="flex flex-wrap items-center gap-3 p-4"><div className="min-w-[170px] flex-1"><p className="text-xs font-bold">{item.user.shopName} <span className="font-normal text-[#858a93]">· {item.user.identifier}</span></p><p className="mt-1 text-xs">{fmt(item.amountCents)} <span className="ml-1 text-[9px] uppercase text-[#858a93]">{item.status}</span></p>{item.payoutAccount && <p className="mt-1 text-[10px] text-[#777c85]">{item.payoutAccount}</p>}{item.receiptUrl && <a href={item.receiptUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block text-[10px] font-bold text-[#1688ff]">View receipt</a>}</div>{item.status === "PENDING" && <div className="flex gap-2"><button onClick={() => void review(action, item.id, "approve")} className="flex items-center gap-1 rounded-lg bg-[#07875d] px-3 py-2 text-[10px] font-bold text-white"><Check size={13} />Approve</button><button onClick={() => void review(action, item.id, "reject")} className="flex items-center gap-1 rounded-lg border border-[#ffd4dc] px-3 py-2 text-[10px] font-bold text-[#d83450]"><X size={13} />Reject</button></div>}</div>)}{list.length === 0 && <p className="p-6 text-center text-xs text-[#888d96]">No requests.</p>}</div></section>)}</div>}

          {section === "chat" && <section className="grid h-[min(70vh,680px)] overflow-hidden rounded-2xl border border-[#eceef1] bg-white md:grid-cols-[250px_1fr]">
            <aside className="market-scrollbar max-h-40 overflow-auto border-b border-[#eceef1] md:max-h-none md:border-b-0 md:border-r"><div className="flex items-center gap-2 p-4 text-xs font-extrabold"><Headset size={16} />Customer service inbox</div>{threads.map((thread) => <button key={thread.id} onClick={() => setSelectedThread(thread.id)} className={`w-full border-t border-[#f0f1f3] p-3 text-left ${selectedThread === thread.id ? "bg-[#fff3f5]" : "hover:bg-[#fafafa]"}`}><p className="truncate text-xs font-bold">{thread.user.shopName}</p><p className="mt-1 truncate text-[10px] text-[#858a93]">{thread.user.identifier}</p><p className="mt-1 text-[9px] text-[#a0a4ac]">{thread.messages.at(-1)?.body || "Image attachment"}</p></button>)}</aside>
            <div className="flex min-h-0 flex-col"><div className="flex-1 space-y-3 overflow-auto bg-[#fafbfc] p-4">{threads.find((thread) => thread.id === selectedThread)?.messages.map((item) => <div key={item.id} className={`flex ${item.senderRole === "SUPER_ADMIN" ? "justify-end" : item.system ? "justify-center" : "justify-start"}`}>{item.system ? <span className="rounded-full bg-[#eff1f3] px-3 py-1 text-[9px] text-[#777c85]">{item.body}</span> : <div className={`max-w-[85%] rounded-xl px-3 py-2 ${item.senderRole === "SUPER_ADMIN" ? "bg-[#17191f] text-white" : "bg-white shadow-sm"}`}>{item.imageUrl && <a href={item.imageUrl} target="_blank" rel="noreferrer"><img src={item.imageUrl} alt="Chat image" className="mb-2 max-h-48 rounded-lg" /></a>}{item.body && <p className="text-xs leading-5">{item.body}</p>}<p className="mt-1 text-right text-[9px] opacity-60">{new Date(item.createdAt).toLocaleTimeString()}</p></div>}</div>)}</div>
              <form onSubmit={sendAdminMessage} className="border-t border-[#eceef1] p-3">{chatImageUrl && <div className="mb-2 flex items-center gap-2 text-[10px] text-[#07875d]">Image ready to send<img src={chatImageUrl} alt="Chat image preview" className="h-8 w-8 rounded object-cover" /><button type="button" onClick={() => setChatImageUrl("")} className="font-bold text-[#e9274d]">Remove</button></div>}<div className="flex gap-2"><label className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-[#f4f5f6] text-[#70757e]"><ImagePlus size={16} /><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadChatImage} /></label><input value={message} onChange={(e) => setMessage(e.target.value)} className="h-10 min-w-0 flex-1 rounded-xl bg-[#f5f6f7] px-3 text-xs outline-none" placeholder="Reply to seller..." /><button disabled={!selectedThread || (!message.trim() && !chatImageUrl)} className="flex h-10 items-center gap-1.5 rounded-xl bg-[#fe2c55] px-3 text-xs font-bold text-white disabled:opacity-40"><Send size={14} />Send</button></div></form>
            </div>
          </section>}

          {section === "settings" && <div className="grid items-start gap-4 xl:grid-cols-2">
            <form onSubmit={saveSettings} className="rounded-2xl border border-[#eceef1] bg-white p-5"><h2 className="text-sm font-extrabold">Payment instructions</h2><p className="mt-1 text-xs text-[#858a93]">Details shown to sellers when they submit deposits.</p><div className="mt-4 space-y-3">{(["bankName", "accountName", "accountNumber"] as const).map((key) => <label key={key} className="block text-[10px] font-semibold capitalize text-[#656a74]">{key.replace(/([A-Z])/g, " $1")}<input value={payment[key] ?? ""} onChange={(e) => setPayment({ ...payment, [key]: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-[#e5e7eb] px-3 text-xs outline-none focus:border-[#17191f]" /></label>)}
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-[#d6d9df] p-3 text-[10px] font-semibold text-[#737882]"><ImagePlus size={16} />{payment.qrImageUrl ? "Payment QR uploaded" : "Upload payment QR image"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadQr} /></label>{payment.qrImageUrl && <img src={payment.qrImageUrl} alt="Payment QR preview" className="h-24 w-24 rounded-lg object-contain" />}
              <button className="h-10 w-full rounded-lg bg-[#17191f] text-xs font-bold text-white">Save payment settings</button></div></form>
            <div className="rounded-2xl border border-[#eceef1] bg-white p-5"><div className="flex items-start justify-between"><div><h2 className="text-sm font-extrabold">Profit tiers & settlement time</h2><p className="mt-1 text-xs text-[#858a93]">Ranges are contiguous. Duration is shared across orders in that tier.</p></div><button onClick={() => void saveTiers()} className="rounded-lg bg-[#fe2c55] px-3 py-2 text-[10px] font-bold text-white">Save tiers</button></div>
              <div className="mt-4 space-y-2">{tiers.map((tier, index) => <div key={tier.id} className="grid grid-cols-2 items-end gap-2 rounded-xl bg-[#f8f9fa] p-2 sm:grid-cols-[1fr_80px_80px_75px_90px]"><span className="col-span-2 text-[9px] font-bold uppercase text-[#828791] sm:col-span-1">Tier {index + 1}</span><label className="text-[9px] text-[#828791]">Min $<input type="number" min=".01" step=".01" value={(tier.minCents / 100).toFixed(2)} onChange={(e) => setTiers(tiers.map((item, i) => i === index ? { ...item, minCents: Math.round(Number(e.target.value) * 100) } : item))} className="mt-1 h-8 w-full rounded-md border border-[#e1e3e7] px-2 text-xs text-[#17191f]" /></label><label className="text-[9px] text-[#828791]">Max $<input type="number" min=".01" step=".01" value={(tier.maxCents / 100).toFixed(2)} onChange={(e) => setTiers(tiers.map((item, i) => i === index ? { ...item, maxCents: Math.round(Number(e.target.value) * 100) } : item))} className="mt-1 h-8 w-full rounded-md border border-[#e1e3e7] px-2 text-xs text-[#17191f]" /></label><label className="text-[9px] text-[#828791]">Profit %<input type="number" step=".1" value={tier.percent} onChange={(e) => setTiers(tiers.map((item, i) => i === index ? { ...item, percent: Number(e.target.value) } : item))} className="mt-1 h-8 w-full rounded-md border border-[#e1e3e7] px-2 text-xs text-[#17191f]" /></label><label className="text-[9px] text-[#828791]">Minutes<input type="number" min="1" value={Math.round(tier.durationSeconds / 60)} onChange={(e) => setTiers(tiers.map((item, i) => i === index ? { ...item, durationSeconds: Number(e.target.value) * 60 } : item))} className="mt-1 h-8 w-full rounded-md border border-[#e1e3e7] px-2 text-xs text-[#17191f]" /></label></div>)}</div>
            </div>
          </div>}
        </div>
      </div>

      {dispatchOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"><form onSubmit={submitDispatch} className="market-scrollbar max-h-[90vh] w-full max-w-[560px] overflow-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Manual fulfillment</p><h2 className="mt-1 text-lg font-extrabold">Dispatch an order</h2></div><button type="button" onClick={() => setDispatchOpen(false)} className="rounded-lg p-2 text-[#777c85] hover:bg-[#f2f3f5]"><X size={18} /></button></div>
        <div className="space-y-3">
          <label className="block text-xs font-semibold">Target shop<select required value={dispatch.userId} onChange={(e) => void chooseSeller(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[#e5e7eb] bg-white px-3 text-xs"><option value="">Select an approved seller</option>{dispatchUsers.map((user) => <option key={user.id} value={user.id}>{user.shopName} · {user.identifier}</option>)}</select></label>
          <label className="block text-xs font-semibold">Imported product<select required value={dispatch.productId} onChange={(e) => setDispatch({ ...dispatch, productId: e.target.value, variant: "" })} className="mt-1.5 h-11 w-full rounded-xl border border-[#e5e7eb] bg-white px-3 text-xs"><option value="">Select a product</option>{imports.map((item) => <option key={item.product.id} value={item.product.id}>{item.product.name} · {fmt(item.product.baseCents)}</option>)}</select></label>
          {selectedProduct && Object.entries(selectedProduct.variants).map(([key, values]) => <label key={key} className="block text-xs font-semibold">{key}<select value={dispatch.variant} onChange={(e) => setDispatch({ ...dispatch, variant: `${key}: ${e.target.value}` })} className="mt-1.5 h-10 w-full rounded-xl border border-[#e5e7eb] bg-white px-3 text-xs">{values.map((value) => <option key={value}>{value}</option>)}</select></label>)}
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold">Quantity<input required type="number" min="1" max="10000" value={dispatch.quantity} onChange={(e) => setDispatch({ ...dispatch, quantity: Number(e.target.value) })} className="mt-1.5 h-10 w-full rounded-xl border border-[#e5e7eb] px-3 text-xs" /></label><label className="text-xs font-semibold">Settlement minutes<input type="number" min="1" value={dispatch.durationMinutes} onChange={(e) => setDispatch({ ...dispatch, durationMinutes: e.target.value })} placeholder="Use tier default" className="mt-1.5 h-10 w-full rounded-xl border border-[#e5e7eb] px-3 text-xs" /></label></div>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold">Buyer name<input required value={dispatch.buyerName} onChange={(e) => setDispatch({ ...dispatch, buyerName: e.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-[#e5e7eb] px-3 text-xs" /></label><label className="text-xs font-semibold">Profit override % <span className="font-normal text-[#969aa2]">(optional)</span><input type="number" min="0" max="100" step=".1" value={dispatch.profitPercent} onChange={(e) => setDispatch({ ...dispatch, profitPercent: e.target.value })} placeholder="Use tier" className="mt-1.5 h-10 w-full rounded-xl border border-[#e5e7eb] px-3 text-xs" /></label></div>
          <label className="block text-xs font-semibold">Delivery location<input required value={dispatch.deliveryLocation} onChange={(e) => setDispatch({ ...dispatch, deliveryLocation: e.target.value })} className="mt-1.5 h-10 w-full rounded-xl border border-[#e5e7eb] px-3 text-xs" /></label>
          <p className="rounded-lg bg-[#f7f8fa] p-3 text-[10px] leading-5 text-[#777c85]">Order will appear as incoming for seller confirmation. The seller&apos;s available balance is only reserved when they confirm dispatch.</p>
        </div>
        <button className="mt-4 h-11 w-full rounded-xl bg-[#fe2c55] text-xs font-bold text-white">Dispatch order</button>
      </form></div>}
    </div>
  );
}
