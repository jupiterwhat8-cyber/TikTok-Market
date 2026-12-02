"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, BadgeCheck, CircleDollarSign, LockKeyhole, WalletCards } from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";

type WalletData = { account: { availableCents: number; frozenCents: number; status: string; shopName: string; payoutAccount: string | null }; paymentDetails: { bankName?: string; accountName?: string; accountNumber?: string; qrImageUrl?: string } | null; ledger: { id: string; type: string; amountCents: number; description: string; createdAt: string }[]; deposits: { id: string; amountCents: number; status: string; createdAt: string }[]; withdrawals: { id: string; amountCents: number; status: string; createdAt: string }[] };
const fmt = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

export default function WalletPage() {
  const [data, setData] = useState<WalletData | null>(null);
  const [amount, setAmount] = useState("");
  const [receipt, setReceipt] = useState("");
  const [payoutAccount, setPayoutAccount] = useState("");
  const [pin, setPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"deposit" | "withdraw">("deposit");
  const load = () => fetch("/api/wallet").then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error); setData(result); setPayoutAccount(result.account.payoutAccount ?? ""); }).catch((reason) => setError(reason.message));
  useEffect(() => { void load(); }, []);
  const uploadReceipt = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData(); form.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) setError(result.error); else { setReceipt(result.url); setError(""); }
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setSuccess(""); setBusy(true);
    try {
      const body = tab === "deposit" ? { action: "deposit", amount: Number(amount), receiptUrl: receipt } : { action: "withdraw", amount: Number(amount), payoutAccount, pin };
      const response = await fetch("/api/wallet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setSuccess(tab === "deposit" ? "Deposit submitted for admin review." : "Withdrawal request submitted.");
      setAmount(""); setReceipt(""); setPin(""); void load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Request failed."); }
    finally { setBusy(false); }
  };
  const savePin = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch("/api/wallet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "set-pin", pin: newPin }) });
    const result = await response.json();
    if (!response.ok) setError(result.error); else { setSuccess("Withdrawal PIN saved securely."); setNewPin(""); }
  };
  const savePayout = async () => {
    const response = await fetch("/api/wallet", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "set-payout", payoutAccount }) });
    const result = await response.json();
    if (!response.ok) setError(result.error); else { setSuccess("Payout account saved."); void load(); }
  };
  if (!data) return <div className="rounded-2xl bg-white p-8 text-sm text-[#7b808a]">{error || "Loading wallet..."}{error && <> · <Link href="/login" className="font-bold text-[#fe2c55]">Sign in</Link></>}</div>;
  const approved = data.account.status === "APPROVED";
  return (
    <div className="mx-auto max-w-[1150px]">
      <div className="mb-6"><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Money management</p><h1 className="mt-1 text-2xl font-extrabold">Wallet</h1><p className="mt-1 text-sm text-[#7b808a]">Track available funds, reserved capital, and requests.</p></div>
      {!approved && <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#f2dfb6] bg-[#fff9eb] p-3 text-xs text-[#856319]"><BadgeCheck size={16} />Account pending approval. Wallet requests will become available when your account is approved.</div>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <section className="rounded-2xl bg-[#17191f] p-5 text-white"><div className="flex items-center justify-between"><span className="text-xs font-medium text-white/60">Available balance</span><WalletCards size={18} className="text-[#25f4ee]" /></div><p className="mt-3 text-[30px] font-extrabold tracking-tight">{fmt(data.account.availableCents)}</p><p className="mt-2 text-[10px] text-white/50">Ready for eligible withdrawals and order fulfillment</p></section>
        <section className="rounded-2xl border border-[#eceef1] bg-white p-5"><div className="flex items-center justify-between"><span className="text-xs font-medium text-[#7d828b]">In-order (frozen) balance</span><LockKeyhole size={17} className="text-[#ef9a32]" /></div><p className="mt-3 text-[30px] font-extrabold tracking-tight">{fmt(data.account.frozenCents)}</p><p className="mt-2 text-[10px] text-[#90949c]">Capital reserved for active orders</p></section>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <section className="rounded-2xl border border-[#eceef1] bg-white p-5 sm:p-6">
          <div className="flex gap-2 border-b border-[#eceef1] pb-4"><button onClick={() => setTab("deposit")} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold ${tab === "deposit" ? "bg-[#fff0f3] text-[#e9274d]" : "text-[#767b84]"}`}><ArrowDownToLine size={15} />Deposit</button><button onClick={() => setTab("withdraw")} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold ${tab === "withdraw" ? "bg-[#fff0f3] text-[#e9274d]" : "text-[#767b84]"}`}><ArrowUpFromLine size={15} />Withdraw</button></div>
          {tab === "deposit" && <div className="my-4 rounded-xl bg-[#f7f8fa] p-4"><h2 className="text-xs font-bold">Payment instructions</h2>{data.paymentDetails?.qrImageUrl && <img src={data.paymentDetails.qrImageUrl} alt="Admin payment QR code" className="mt-3 h-32 w-32 rounded-lg bg-white object-contain" />}<p className="mt-2 text-xs text-[#70757f]">{data.paymentDetails?.bankName || "Payment details will be shared by the administrator."}</p>{data.paymentDetails?.accountName && <p className="mt-1 text-xs text-[#70757f]">Account name: {data.paymentDetails.accountName}</p>}{data.paymentDetails?.accountNumber && <p className="mt-1 text-xs font-semibold text-[#33363d]">Account: {data.paymentDetails.accountNumber}</p>}</div>}
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-xs font-semibold">Amount (USD)<span className="mt-2 flex h-11 items-center rounded-xl border border-[#e5e7eb] px-3"><span className="mr-2 text-[#92969d]">$</span><input type="number" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder="0.00" /></span></label>
            {tab === "deposit" ? <><label className="block cursor-pointer rounded-xl border border-dashed border-[#d6d9df] bg-[#fafbfc] p-4 text-center text-xs font-semibold text-[#656a74]">{receipt ? "Payment receipt attached ✓" : "Upload payment receipt"}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadReceipt} /></label>{receipt && <img src={receipt} alt="Payment receipt preview" className="max-h-48 rounded-xl object-contain" />}</> : <>
              <label className="block text-xs font-semibold">Payout account details<input required value={payoutAccount} onChange={(e) => setPayoutAccount(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#17191f]" placeholder="Bank, account name and number" /></label>
              <label className="block text-xs font-semibold">6-digit withdrawal PIN<input required inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm tracking-[.3em] outline-none focus:border-[#17191f]" placeholder="••••••" /></label>
            </>}
            {error && <p role="alert" className="text-xs text-[#dc2626]">{error}</p>}{success && <p role="status" className="text-xs text-[#07875d]">{success}</p>}
            <button disabled={busy || !approved} className="h-11 w-full rounded-xl bg-[#fe2c55] text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Submitting..." : `Submit ${tab} request`}</button>
          </form>
        </section>
        <section className="rounded-2xl border border-[#eceef1] bg-white p-5">
          <h2 className="text-sm font-extrabold">Security</h2><p className="mt-1 text-xs leading-5 text-[#858a93]">Set a separate PIN to authorize withdrawal requests. It is securely hashed.</p>
          <label className="mt-4 block text-xs font-semibold">Bound payout account<input value={payoutAccount} onChange={(e) => setPayoutAccount(e.target.value)} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-xs outline-none focus:border-[#17191f]" placeholder="Bank, account name and number" /></label><button type="button" onClick={() => void savePayout()} disabled={!approved} className="mt-2 h-9 w-full rounded-lg border border-[#e6e8eb] text-[10px] font-bold hover:bg-[#f8f9fa] disabled:opacity-50">Save payout account</button>
          <form onSubmit={savePin} className="mt-4"><label className="text-xs font-semibold">New 6-digit PIN<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} className="mt-2 h-11 w-full rounded-xl border border-[#e5e7eb] px-3 text-sm tracking-[.3em] outline-none focus:border-[#17191f]" placeholder="••••••" /></label><button disabled={!approved} className="mt-3 h-10 w-full rounded-xl border border-[#e6e8eb] text-xs font-bold hover:bg-[#f8f9fa] disabled:opacity-50">Save withdrawal PIN</button></form>
          <div className="mt-6 border-t border-[#eff0f2] pt-4"><h3 className="text-xs font-bold">Recent activity</h3>{[...data.deposits.map((item) => ({ ...item, type: "Deposit" })), ...data.withdrawals.map((item) => ({ ...item, type: "Withdraw" }))].slice(0, 5).map((item) => <div key={`${item.type}-${item.id}`} className="flex justify-between border-b border-[#f1f2f4] py-3 text-[10px] last:border-0"><span className="font-semibold">{item.type} · {fmt(item.amountCents)}</span><span className="text-[#858a93]">{item.status}</span></div>)}{data.deposits.length + data.withdrawals.length === 0 && <p className="mt-3 text-[11px] text-[#92969d]">No requests yet.</p>}</div>
          <Link href="/records" className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#fe2c55]">View all records <CircleDollarSign size={14} /></Link>
        </section>
      </div>
    </div>
  );
}
