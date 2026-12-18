import Link from "next/link";
import { HolderSnapshot } from "@/components/HolderSnapshot";
import { Header } from "@/components/Header";
export default function CommunityPage(){
  return <main className="min-h-screen pb-16"><Header/><section className="mx-auto max-w-5xl px-4 pt-12 md:px-8">
    <h1 className="text-3xl font-semibold md:text-5xl">Community payouts</h1>
    <p className="mt-4 text-sm leading-6 text-ink-muted">Reward the people building with you. Keep the treasury in your wallet, and prepare transparent payments in batches.</p>
    <div className="mt-8 grid gap-4 sm:grid-cols-2">{[
      ["Contributor payments","Import confirmed wallet addresses and individual amounts. Save a recurring plan for the next payout."],
      ["NFT holder rewards","Use a verified holder snapshot, remove duplicates and calculate each reward before importing. Recheck ownership and eligibility at distribution."],
      ["Treasury management","Set an explicit payment budget, choose a due date, and download each unsigned batch for wallet review."],
      ["Discord payouts","Deploy the signed-interaction endpoint and register /payout for server managers. The command opens the payout planner privately."],
    ].map(([title,description])=><article key={title} className="rounded-2xl border border-ink-border bg-ink-surface p-6"><h2 className="text-lg font-semibold">{title}</h2><p className="mt-3 text-sm leading-6 text-ink-muted">{description}</p></article>)}</div>
    <HolderSnapshot />
    <Link className="mt-6 inline-block rounded-lg bg-ink-accent px-5 py-3 text-sm font-semibold text-ink-bg" href="/automate">Prepare a payout</Link>
    <p className="mt-5 text-xs leading-6 text-ink-muted">Discord installation and holder reward eligibility are administrator-managed. Paying gas in stablecoins requires a compatible smart account and separate paymaster approval; it is not enabled in the sender.</p>
    <div className="mt-4 flex flex-wrap gap-5"><Link href="/agents" className="text-sm text-ink-accent underline">Developer documentation</Link><Link href="/queue" className="text-sm text-ink-accent underline">Payout queue</Link><Link href="/mint" className="text-sm text-ink-accent underline">ABYSS art preview</Link></div>
  </section></main>;
}
