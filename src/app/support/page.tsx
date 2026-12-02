"use client";

import Link from "next/link";
import { ArrowUp, ImagePlus, MessageCircle, ShieldCheck } from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";

type Message = { id: string; body: string | null; imageUrl: string | null; system: boolean; senderRole: string | null; createdAt: string };
export default function SupportPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const load = () => fetch("/api/chat").then(async (response) => { const result = await response.json(); if (!response.ok) throw new Error(result.error); setMessages(result.thread?.messages ?? []); }).catch((reason) => setError(reason.message));
  useEffect(() => { void load(); const timer = window.setInterval(() => { void load(); }, 2500); return () => clearInterval(timer); }, []);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);
  const attach = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData(); form.append("file", file);
    const response = await fetch("/api/upload", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok) setError(result.error); else { setImageUrl(result.url); setError(""); }
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: text, imageUrl }) });
    const result = await response.json();
    if (!response.ok) { setError(result.error); return; }
    setText(""); setImageUrl(""); setError(""); void load();
  };
  return (
    <div className="mx-auto max-w-[860px]">
      <div className="mb-5"><p className="text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">We&apos;re here to help</p><h1 className="mt-1 text-2xl font-extrabold">Customer service</h1><p className="mt-1 text-sm text-[#7b808a]">Send a message to our support team. New replies appear automatically.</p></div>
      {error && <p className="mb-3 rounded-xl bg-[#fff1f2] p-3 text-xs text-[#dc2626]">{error} · <Link href="/login" className="font-bold underline">Sign in</Link></p>}
      <section className="flex h-[min(68vh,680px)] flex-col overflow-hidden rounded-2xl border border-[#eceef1] bg-white">
        <header className="flex items-center gap-3 border-b border-[#eceef1] px-4 py-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-[#e8fbfa] text-[#008e88]"><MessageCircle size={18} /></span><div><p className="text-xs font-bold">Tiktok Market Support</p><p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#07875d]"><span className="h-1.5 w-1.5 rounded-full bg-[#07875d]" />Replies sync automatically <ShieldCheck size={11} /></p></div></header>
        <div className="market-scrollbar flex-1 space-y-3 overflow-y-auto bg-[#fafbfc] p-4">
          {messages.map((message) => <div key={message.id} className={`flex ${message.senderRole === "SUPER_ADMIN" ? "justify-start" : message.system ? "justify-center" : "justify-end"}`}>
            {message.system ? <div className="rounded-full bg-[#eff1f3] px-3 py-1.5 text-[10px] text-[#777c85]">{message.body}</div> : <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 ${message.senderRole === "SUPER_ADMIN" ? "rounded-tl-sm bg-white shadow-sm" : "rounded-tr-sm bg-[#fe2c55] text-white"}`}>
              {message.imageUrl && <a href={message.imageUrl} target="_blank" rel="noreferrer"><img src={message.imageUrl} alt="Chat attachment" className="mb-2 max-h-56 rounded-lg object-cover" /></a>}
              {message.body && <p className="whitespace-pre-wrap text-xs leading-5">{message.body}</p>}
              <p className={`mt-1 text-right text-[9px] ${message.senderRole === "SUPER_ADMIN" ? "text-[#a3a6ad]" : "text-white/65"}`}>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · Delivered</p>
            </div>}
          </div>)}
          <div ref={bottom} />
        </div>
        <form onSubmit={send} className="border-t border-[#eceef1] p-3">
          {imageUrl && <div className="mb-2 flex items-center gap-2 text-[10px] text-[#07875d]">Image ready to send <img src={imageUrl} alt="Attachment preview" className="h-8 w-8 rounded object-cover" /><button type="button" onClick={() => setImageUrl("")} className="font-bold text-[#e9274d]">Remove</button></div>}
          <div className="flex items-center gap-2"><label className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-[#f3f4f6] text-[#717680] hover:bg-[#eceef1]"><ImagePlus size={18} /><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={attach} /></label><input value={text} onChange={(e) => setText(e.target.value)} maxLength={4000} className="h-10 min-w-0 flex-1 rounded-xl bg-[#f5f6f7] px-3 text-xs outline-none focus:ring-1 focus:ring-[#d8dbe0]" placeholder="Type a message..." /><button disabled={!text.trim() && !imageUrl} className="grid h-10 w-10 place-items-center rounded-xl bg-[#fe2c55] text-white disabled:opacity-40"><ArrowUp size={18} /></button></div>
        </form>
      </section>
    </div>
  );
}
