"use client";
import Link from "next/link";

import { WalletButton } from "./WalletButton";
import { useBatch } from "@/context/BatchContext";
import { anvil, ink, inkSepolia } from "@/lib/chains";

export function Header() {
  const { isConnected, walletChainId } = useBatch();
  const network = !isConnected
    ? "Ink"
    : walletChainId === ink.id
      ? "Ink"
      : walletChainId === inkSepolia.id
        ? "Ink Sepolia"
        : walletChainId === anvil.id
          ? "Anvil"
          : "Wrong network";
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-b from-ink-bg/90 to-transparent px-4 py-4 md:px-8">
      <div className="flex items-baseline gap-3">
        <Link href="/" className="text-sm font-semibold tracking-[0.2em] text-ink-text">TENTACLE</Link>
        <span className="hidden text-xs text-ink-muted sm:inline">Non-custodial batch payments</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="rounded-full border border-ink-border px-3 py-1 text-xs text-ink-muted">
          {network}
        </span>
        <WalletButton />
      </div>
      <nav aria-label="Main navigation" className="order-last flex w-full flex-wrap gap-x-5 gap-y-2 text-xs text-ink-muted md:order-none md:w-auto">
        <Link className="hover:text-ink-text" href="/">Send</Link>
        <Link className="hover:text-ink-text" href="/automate">Automate</Link>
        <Link className="hover:text-ink-text" href="/queue">Queue</Link>
        <Link className="hover:text-ink-text" href="/stats">Activity</Link>
        <Link className="hover:text-ink-text" href="/agents">Developers</Link>
        <Link className="hover:text-ink-text" href="/community">Community</Link>
        <Link className="font-semibold text-ink-accent hover:text-ink-text" href="/mint">ABYSS</Link>
      </nav>
    </header>
  );
}

