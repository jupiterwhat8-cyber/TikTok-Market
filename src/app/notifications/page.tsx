"use client";

import Link from "next/link";
import { Bell, CheckCheck, PackageCheck } from "lucide-react";
import { useEffect, useState } from "react";

type Notification = { id: string; title: string; body: string; readAt: string | null; createdAt: string };
export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([]);
  const [error, setError] = useState("");
  const load = () => fetch("/api/notifications").then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error); setItems(result.notifications); }).catch((reason) => setError(reason.message));
  useEffect(() => { void load(); }, []);
  const markRead = async () => { await fetch("/api/notifications", { method: "POST" }); void load(); };
  return <div className="mx-auto max-w-[860px]"><div className="mb-5 flex items-end justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Updates</p><h1 className="mt-1 text-2xl font-extrabold">Notifications</h1></div><button onClick={markRead} className="flex items-center gap-1.5 text-xs font-bold text-[#777c85]"><CheckCheck size={15} />Mark all as read</button></div>
    {error && <p className="mb-3 text-sm text-[#dc2626]">{error} · <Link href="/login" className="font-bold">Sign in</Link></p>}
    <section className="overflow-hidden rounded-2xl border border-[#eceef1] bg-white">{items.map((item) => <div key={item.id} className={`flex gap-3 border-b border-[#f0f1f3] p-4 last:border-0 ${!item.readAt ? "bg-[#fffafb]" : ""}`}><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#fff0f3] text-[#e9274d]"><PackageCheck size={17} /></span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h2 className="text-xs font-bold">{item.title}</h2>{!item.readAt && <span className="h-1.5 w-1.5 rounded-full bg-[#fe2c55]" />}</div><p className="mt-1 text-xs leading-5 text-[#777c85]">{item.body}</p><p className="mt-1.5 text-[10px] text-[#9a9ea5]">{new Date(item.createdAt).toLocaleString()}</p></div></div>)}{items.length === 0 && <div className="py-16 text-center"><Bell size={24} className="mx-auto text-[#a2a6ad]" /><p className="mt-3 text-sm font-semibold">You&apos;re all caught up</p><p className="mt-1 text-xs text-[#8c9199]">Important order and wallet updates appear here.</p></div>}</section>
  </div>;
}
