import Link from "next/link";

export default function TermsPage() {
  return <article className="mx-auto max-w-[780px] rounded-2xl border border-[#eceef1] bg-white p-6 sm:p-9">
    <Link href="/register" className="text-xs font-bold text-[#fe2c55]">← Back to registration</Link>
    <p className="mt-6 text-[11px] font-bold uppercase tracking-[.15em] text-[#fe2c55]">Tiktok Market</p>
    <h1 className="mt-2 text-3xl font-extrabold">Terms of Service</h1>
    <p className="mt-2 text-xs text-[#8a8f97]">Last updated December 2, 2026</p>
    <div className="mt-7 space-y-5 text-sm leading-6 text-[#636872]">
      <section><h2 className="font-bold text-[#17191f]">Using the marketplace</h2><p className="mt-1">You are responsible for accurate account, shop, buyer, and fulfillment information. Keep your sign-in credentials and withdrawal PIN private, and use the service only for lawful commerce.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Seller review and fulfillment</h2><p className="mt-1">New seller accounts remain pending until reviewed. A seller must have sufficient available funds to confirm an order. Confirmed orders reserve the displayed capital until settlement or an administrator-approved resolution.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Wallet and payment requests</h2><p className="mt-1">Deposit requests require a receipt and administrator review. Withdrawal requests are subject to review and the payout details provided by the seller. Displayed margins and settlement estimates are platform settings, not a promise of earnings or investment returns.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Account integrity</h2><p className="mt-1">Do not upload documents or images you are not authorized to share. Accounts may be restricted while suspected abuse, inaccurate identity details, or fulfillment issues are reviewed.</p></section>
      <section><h2 className="font-bold text-[#17191f]">Support</h2><p className="mt-1">For account or order assistance, contact the team through <Link href="/support" className="font-semibold text-[#e9274d]">Customer service</Link>.</p></section>
    </div>
  </article>;
}
