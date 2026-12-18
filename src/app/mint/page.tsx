import Link from "next/link";
import { Header } from "@/components/Header";
export default function MintPage(){
  return <main className="min-h-screen pb-16"><Header/><section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:px-8 md:py-20">
    <div className="relative aspect-square overflow-hidden rounded-3xl border border-ink-border bg-ink-surface" style={{background:"radial-gradient(ellipse at 64% 29%,#7c6cff66,transparent 42%),radial-gradient(ellipse at 24% 70%,#21a4b83b,transparent 40%),#0b0b0e"}}>
      <div className="absolute inset-0 opacity-25" style={{backgroundImage:"linear-gradient(#7c6cff44 1px,transparent 1px),linear-gradient(90deg,#7c6cff44 1px,transparent 1px)",backgroundSize:"24px 24px"}}/>
      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"><span className="text-6xl font-semibold tracking-tighter text-ink-accent">[ ]</span><p className="mt-5 text-xs uppercase tracking-widest text-ink-muted">Generative art workspace</p></div>
    </div>
    <div><p className="text-xs uppercase tracking-[0.2em] text-ink-muted">Tentacle / Ink</p><h1 className="mt-3 text-4xl font-semibold tracking-tight md:text-6xl">The collection</h1><p className="mt-5 text-sm leading-7 text-ink-muted">An original code-driven art collection is in development. Final artwork, edition size and mint parameters will be determined after the payment platform is validated.</p><div className="mt-8 rounded-2xl border border-ink-border bg-ink-surface p-6">
      <h2 className="text-lg font-semibold">Mint not open</h2><p className="mt-3 text-sm leading-6 text-ink-muted">No NFT contract, supply, price or date has been announced. This preview cannot collect payment or request a signature.</p><button type="button" disabled className="mt-5 w-full cursor-not-allowed rounded-lg bg-ink-raised p-3 text-sm text-ink-muted">Mint unavailable</button>
      </div><Link href="/" className="mt-6 inline-block text-sm text-ink-accent underline">Return to payments</Link></div>
  </section></main>;
}
