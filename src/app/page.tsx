"use client";
import Link from "next/link";

import { Header } from "@/components/Header";
import { Banner } from "@/components/Banner";
import { NetworkGate } from "@/components/NetworkGate";
import { AssetSelector } from "@/components/AssetSelector";
import { ModeSelector } from "@/components/ModeSelector";
import { EqualPaymentForm } from "@/components/EqualPaymentForm";
import { CustomPaymentForm } from "@/components/CustomPaymentForm";
import { RecipientList } from "@/components/RecipientList";
import { CsvImport } from "@/components/CsvImport";
import { GasTopUpControl } from "@/components/GasTopUpControl";
import { SafetyPanel } from "@/components/SafetyPanel";
import { BatchPlanPanel } from "@/components/BatchPlanPanel";
import { ReviewPanel } from "@/components/ReviewPanel";
import { TransactionProgress } from "@/components/TransactionProgress";
import { Receipt } from "@/components/Receipt";
import { useBatch } from "@/context/BatchContext";
import { formatAmount } from "@/lib/amounts";
import { isAnvilEnabled } from "@/lib/chains";
import { assetSymbol } from "@/types/tentacle";

export default function Page() {
  const {
    validPairs,
    totalAsset,
    decimals,
    asset,
    equalAmountRaw,
    mode,
    cost,
    blocked,
    setReviewOpen,
    chainOk,
  } = useBatch();

  return (
    <div className="min-h-screen">
      <div className="relative overflow-hidden border-b border-ink-border">
        <Banner />
        <div className="absolute inset-x-0 top-0">
          <Header />
        </div>
        <div className="absolute inset-x-0 bottom-0 px-4 pb-5 md:pb-8">
          <p className="mx-auto text-center text-3xl font-semibold tracking-tight text-ink-text md:text-5xl">
            One send. Every wallet.
          </p>
          <p className="mx-auto mt-2 text-center text-sm text-ink-muted">
            One transaction. Many recipients. Built on Ink.
          </p>
          {isAnvilEnabled() ? (
            <p className="mx-auto mt-3 text-center text-xs text-ink-warning">
              Local Anvil demo — test ETH only. Nothing here is real money.
            </p>
          ) : null}
        </div>
      </div>
      <main className="mx-auto max-w-6xl px-4 pb-10 md:px-8">
        <div className="my-8 grid gap-3 sm:grid-cols-3">
          {[
            ["Automate", "Plan recurring payroll, rewards and treasury payouts.", "/automate"],
            ["Activity", "Inspect verified onchain batch events.", "/stats"],
            ["Build", "Integrate with the API, SDK and MCP.", "/agents"],
          ].map(([title, description, href]) => (
            <Link key={href} href={href} className="rounded-2xl border border-ink-border bg-ink-surface p-5 transition hover:border-ink-accent">
              <h2 className="font-semibold text-ink-text">{title} <span className="float-right text-ink-accent">↗</span></h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
            </Link>
          ))}
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6 rounded-2xl border border-ink-border bg-ink-surface p-5 md:p-8">
          <div className="border-b border-ink-border pb-5">
            <h1 className="text-2xl font-semibold text-ink-text">Send a batch</h1>
            <p className="mt-2 text-sm text-ink-muted">Review recipients, amounts and network cost before approving in your wallet.</p>
          </div>
          <NetworkGate>
            <AssetSelector />
            <ModeSelector />
            <EqualPaymentForm />
            <CustomPaymentForm />
            <RecipientList />
            <CsvImport />
            <GasTopUpControl />
            <BatchPlanPanel />

            <dl className="space-y-1 border-t border-ink-border pt-4 text-sm">
              <div className="flex justify-between text-ink-muted">
                <dt className="amount-label">Recipients</dt>
                <dd className="text-ink-text">{validPairs.recipients.length}</dd>
              </div>
              {mode === "equal" ? (
                <div className="flex justify-between text-ink-muted">
                  <dt className="amount-label">Amount each</dt>
                  <dd className="amount-display text-ink-text">
                    {equalAmountRaw} {assetSymbol(asset)}
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between text-ink-muted">
                <dt className="amount-label">Total</dt>
                <dd className="amount-display text-lg text-ink-text">
                  {formatAmount(totalAsset, decimals)} {assetSymbol(asset)}
                </dd>
              </div>
              <div className="flex justify-between text-ink-muted">
                <dt className="amount-label">Tentacle fee</dt>
                <dd className="text-ink-text">0 {assetSymbol(asset)}</dd>
              </div>
              <div className="flex justify-between text-ink-muted">
                <dt className="amount-label">Est. network cost</dt>
                <dd className="text-ink-text">
                  {cost ? `${formatAmount(cost.totalFee, 18)} ETH` : "—"}
                </dd>
              </div>
            </dl>

            <SafetyPanel />
            <TransactionProgress />
            <Receipt />

            <button
              type="button"
              disabled={blocked || !chainOk}
              onClick={() => setReviewOpen(true)}
              className="min-h-11 w-full rounded-lg bg-ink-accent text-sm font-medium text-ink-bg disabled:opacity-40"
            >
              Review & send
            </button>
          </NetworkGate>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-ink-border bg-ink-surface p-5">
            <p className="text-xs uppercase tracking-wider text-ink-muted">Payment rails</p>
            <p className="mt-3 text-2xl font-semibold text-ink-text">ETH / USDC</p>
            <p className="mt-3 text-sm leading-6 text-ink-muted">No custody. No Tentacle fee. Network fees apply. Every batch is separately reviewed.</p>
          </div>
          <Link href="/community" className="block rounded-2xl border border-ink-border bg-ink-surface p-5 hover:border-ink-accent">
            <h2 className="font-semibold text-ink-text">Community payouts ↗</h2>
            <p className="mt-2 text-sm leading-6 text-ink-muted">Prepare contributor payments, holder rewards and Discord payouts.</p>
          </Link>
          <div className="rounded-2xl border border-ink-border p-5 text-xs leading-6 text-ink-muted">
            Mainnet beta. Contracts are not independently audited. Start with a small test amount.
          </div>
        </aside>
        </div>
        <p className="mx-auto mt-6 text-center text-xs text-ink-muted">
          Never custodial · Simulated before send
        </p>
        <footer className="mt-10 flex justify-center gap-4 text-xs text-ink-muted">
          <Link href="/agents" className="underline">
            For Agents
          </Link>
          <Link href="/stats" className="underline">
            Stats
          </Link>
          <Link href="/terms" className="underline">
            Terms
          </Link>
          <a
            href="https://github.com/enstest1/inc_tentacle"
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            Source
          </a>
        </footer>
      </main>
      <ReviewPanel />
    </div>
  );
}

