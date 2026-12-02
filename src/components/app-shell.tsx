"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Boxes, CircleUserRound, Headset, House, LogOut, Menu, PackageCheck, ScrollText, ShieldCheck, Store, WalletCards } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/components/language-provider";

type SessionUser = { id: string; shopName: string; role: string; status: string; avatarUrl?: string | null };
const navItems = [
  { href: "/", label: "Home", icon: House },
  { href: "/shop", label: "My Shop", icon: Store },
  { href: "/orders", label: "Orders", icon: PackageCheck },
  { href: "/records", label: "Records", icon: ScrollText },
  { href: "/wallet", label: "Wallet", icon: WalletCards },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, languages, t } = useLanguage();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [unread, setUnread] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [session, alerts] = await Promise.all([
          fetch("/api/auth/me").then((response) => response.json()),
          fetch("/api/notifications").then((response) => response.ok ? response.json() : { notifications: [] }),
        ]);
        setUser(session.user);
        setUnread(alerts.notifications?.filter((item: { readAt: string | null }) => !item.readAt).length ?? 0);
      } catch { setUser(null); }
    };
    void load();
    const timer = window.setInterval(() => { void load(); }, 12000);
    return () => window.clearInterval(timer);
  }, [pathname]);

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#eceef1] bg-white/95 px-4 backdrop-blur md:px-8">
        <div className="flex items-center gap-3">
          <button className="rounded-lg p-2 text-[#6b707a] md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu"><Menu size={21} /></button>
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#17191f] text-white"><Boxes size={19} /></span>
            <span className="text-[17px] font-extrabold tracking-tight">tiktok<span className="text-[#fe2c55]"> market</span></span>
          </Link>
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          <label className="flex items-center rounded-lg border border-[#eceef1] bg-white px-2 sm:px-2.5">
            <span className="sr-only">Select language</span>
            <select className="max-w-[74px] bg-transparent py-2 text-[10px] font-medium outline-none sm:max-w-[110px] sm:text-xs" value={language} onChange={(event) => setLanguage(event.target.value)}>
              {languages.map(([code, name]) => <option value={code} key={code}>{name}</option>)}
            </select>
          </label>
          {user ? (
            <>
              <Link href="/notifications" className="relative rounded-lg p-2 text-[#555b65] hover:bg-[#f5f6f7]" aria-label="Notifications">
                <Bell size={20} />{unread > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#fe2c55]" />}
              </Link>
              <Link href="/support" className="hidden items-center gap-1.5 rounded-lg border border-[#eceef1] px-3 py-2 text-xs font-semibold sm:flex"><Headset size={16} />{t("Customer service")}</Link>
              {user.role === "SUPER_ADMIN" && <Link href="/admin" className="hidden items-center gap-1 rounded-lg bg-[#17191f] px-3 py-2 text-xs font-bold text-white lg:flex"><ShieldCheck size={15} />Admin</Link>}
              <button onClick={signOut} title="Sign out" className="hidden rounded-lg p-2 text-[#737782] hover:bg-[#f4f4f5] sm:block"><LogOut size={18} /></button>
              <Link href="/wallet" className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-[#f0f1f3] text-[#777]">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="Profile" className="h-full w-full object-cover" /> : <CircleUserRound size={20} />}
              </Link>
            </>
          ) : <Link className="rounded-lg bg-[#fe2c55] px-4 py-2.5 text-sm font-bold text-white" href="/login">Sign in</Link>}
        </div>
      </header>
      <div className="mx-auto flex max-w-[1600px]">
        <aside className={`${menuOpen ? "fixed inset-y-[68px] left-0 z-20 block shadow-xl" : "hidden"} w-[230px] shrink-0 border-r border-[#eceef1] bg-white p-4 md:sticky md:top-[68px] md:block md:h-[calc(100vh-68px)]`}>
          <div className="mb-3 px-3 pt-3 text-[10px] font-bold uppercase tracking-[.15em] text-[#a0a4ad]">Workspace</div>
          <nav className="space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = pathname === href || (href !== "/" && pathname.startsWith(href));
              return <Link key={href} href={href} onClick={() => setMenuOpen(false)} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold ${active ? "bg-[#fff0f3] text-[#e9274d]" : "text-[#686d77] hover:bg-[#f7f8fa]"}`}><Icon size={18} strokeWidth={active ? 2.4 : 1.8} />{t(label)}{label === "Orders" && unread > 0 && <span className="ml-auto h-2 w-2 rounded-full bg-[#fe2c55]" />}</Link>;
            })}
            <Link href="/support" className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-[#686d77] hover:bg-[#f7f8fa]"><Headset size={18} />{t("Customer service")}</Link>
            {user?.role === "SUPER_ADMIN" && <Link href="/admin" className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold ${pathname.startsWith("/admin") ? "bg-[#17191f] text-white" : "text-[#686d77] hover:bg-[#f7f8fa]"}`}><ShieldCheck size={18} />Admin dashboard</Link>}
          </nav>
          {user && <div className="absolute bottom-5 left-4 right-4 hidden rounded-xl bg-[#f7f8fa] p-3 md:block"><p className="truncate text-xs font-bold">{user.shopName}</p><p className="mt-1 text-[10px] text-[#7b808a]">{user.status === "APPROVED" ? "Verified seller" : user.status === "PENDING" ? "Pending approval" : "Account restricted"}</p></div>}
        </aside>
        <main className="min-h-[calc(100vh-68px)] min-w-0 flex-1 px-4 pb-24 pt-5 md:px-8 md:pb-10 md:pt-8">{children}</main>
      </div>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#e9eaed] bg-white/95 px-1 pb-1 pt-2 backdrop-blur md:hidden">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/" && pathname.startsWith(href));
          return <Link key={href} href={href} className={`flex flex-col items-center gap-1 py-1 text-[10px] font-semibold ${active ? "text-[#fe2c55]" : "text-[#7b808a]"}`}><Icon size={19} strokeWidth={active ? 2.5 : 1.9} />{t(label)}</Link>;
        })}
      </nav>
    </div>
  );
}
