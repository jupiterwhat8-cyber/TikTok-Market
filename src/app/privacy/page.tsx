import Link from "next/link";

export default function PrivacyPage() {
  return <article className="mx-auto max-w-[780px] rounded-2xl border border-[#eceef1] bg-white p-6 sm:p-9">
    <Link href="/register" className="text-xs font-bold text-[#fe2c55]">← Back to registration</Link>
    <p className="mt-6 text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Tiktok Market</p>
    <h1 className="mt-2 text-3xl font-extrabold">Privacy Policy</h1>
    <p className="mt-2 text-xs text-[#8a8f97]">Last updated December 2, 2026</p>
    <div className="mt-7 space-y-5 text-sm leading-6 text-[#636872]">
      <section><h2 className="font-bold text-[#17191f]">Information collected</h2><p className="mt-1">We store shop details, a contact identifier, location, optional invite code, account status, uploaded identity-card images, profile images, support messages, and marketplace and wallet activity needed to operate the service.</p></section>
      <section><h2 className="font-bold text-[#17191f]">How information is used</h2><p className="mt-1">Information is used to review seller accounts, manage orders and payment requests, provide customer support, secure accounts, and maintain transaction records. Identity documents are available to authorized administrators for account review.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Security and retention</h2><p className="mt-1">Passwords and withdrawal PINs are stored as one-way password hashes. Session cookies are HTTP-only. Uploaded files are stored by this installation; administrators should deploy private object storage, define retention periods, and configure access controls before handling real customer data.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Your choices</h2><p className="mt-1">Keep profile and payout details current and contact support for account questions or privacy requests. Applicable local privacy laws may provide additional rights.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Contact</h2><p className="mt-1">Use <Link href="/support" className="font-semibold text-[#e9274d]">Customer service</Link> for privacy and data-handling questions.</p></section>
    </div>
  </article>;
}
