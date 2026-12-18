"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

const example = {
  chainId: 763373,
  asset: "ETH",
  recipients: ["0x1111111111111111111111111111111111111111"],
  amounts: ["0.000001"],
};

export default function AgentsPage() {
  const [origin, setOrigin] = useState("https://YOUR_TENTACLE_HOST");
  useEffect(() => setOrigin(window.location.origin), []);

  const cursorConfig = useMemo(
    () =>
      JSON.stringify(
        {
          mcpServers: {
            tentacle: { url: `${origin}/api/mcp` },
          },
        },
        null,
        2,
      ),
    [origin],
  );

  const curl = `curl -X POST ${origin}/api/agent/prepare \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(example)}'`;

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-10 text-ink-text md:px-6">
      <Link href="/" className="text-sm text-ink-muted underline">
        &lt;- Tentacle
      </Link>
      <div className="mt-8 rounded-2xl border border-ink-border bg-ink-surface p-6 md:p-10">
        <p className="text-xs uppercase tracking-[0.24em] text-ink-muted">Agent infrastructure on Ink</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Tentacle for agents</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-ink-muted">
          Prepare atomic batch-payment transactions for up to 50 recipients. Tentacle never receives
          a private key: the agent&apos;s wallet or smart account reviews and signs the returned payload.
        </p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[
            ["MCP", "Remote Streamable HTTP plus local stdio server."],
            ["HTTP API", "Deterministic unsigned calldata for ETH and configured tokens."],
            ["x402", "V2 discovery metadata live; paid settlement remains explicitly gated."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-xl border border-ink-border p-4">
              <h2 className="font-medium">{title}</h2>
              <p className="mt-2 text-xs leading-5 text-ink-muted">{body}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="mt-6 rounded-2xl border border-ink-border bg-ink-surface p-6">
        <h2 className="text-xl font-semibold">Connect an MCP client</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Point Cursor, Claude Code, VS Code, or another Streamable HTTP MCP client at this endpoint:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl border border-ink-border bg-ink-bg p-4 text-xs">
          {`${origin}/api/mcp`}
        </pre>
        <p className="mt-4 text-xs text-ink-muted">Cursor-style configuration:</p>
        <pre className="mt-2 overflow-x-auto rounded-xl border border-ink-border bg-ink-bg p-4 text-xs">
          {cursorConfig}
        </pre>
      </section>

      <section className="mt-6 rounded-2xl border border-ink-border bg-ink-surface p-6">
        <h2 className="text-xl font-semibold">Call the agent API directly</h2>
        <p className="mt-2 text-sm text-ink-muted">
          The API returns an unsigned transaction payload. Your wallet remains the signer.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl border border-ink-border bg-ink-bg p-4 text-xs">
          {curl}
        </pre>
      </section>

      <section className="mt-6 rounded-2xl border border-ink-border bg-ink-surface p-6">
        <h2 className="text-xl font-semibold">Payment planning and stablecoin gas</h2>
        <p className="mt-3 text-sm leading-6 text-ink-muted">Use POST /api/agent/plan or TentacleClient.preparePlan() for budgeted, unsigned plans. Use GET /api/stats for recent mainnet or testnet events. Discord managers can open a private payout workflow once configured. The receipt-verified payout queue advances recurring dates only after matching transactions.</p>
        <p className="mt-3 text-sm leading-6 text-ink-muted">The optional Ink prepaid USDC developer adapter supports a compatible smart account, explicit reimbursement ceiling, and finite approvals. Production settlement is not yet commissioned; the standard wallet sender still uses ETH.</p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm"><Link className="underline" href="/automate">Open planner</Link><Link className="underline" href="/gas">Stablecoin gas adapter</Link><a className="underline" href="https://docs.inkonchain.com/build/paymaster-integration/prepaid" target="_blank" rel="noreferrer">Official paymaster documentation</a></div>
      </section>
      <section className="mt-6 rounded-2xl border border-ink-border bg-ink-surface p-6">
        <h2 className="text-xl font-semibold">Agent tools</h2>
        <ul className="mt-4 space-y-3 text-sm text-ink-muted">
          <li><code className="text-ink-text">tentacle_prepare_batch</code> - build unsigned batch calldata.</li>
          <li><code className="text-ink-text">tentacle_prepare_plan</code> - budget-limited unsigned recurring payout drafts.</li>
          <li><code className="text-ink-text">tentacle_get_stats</code> - recent verified onchain activity.</li>
          <li><code className="text-ink-text">tentacle_contract_info</code> - inspect configured deployments.</li>
          <li><code className="text-ink-text">tentacle_x402_info</code> - inspect x402 interoperability status.</li>
        </ul>
        <div className="mt-6 flex flex-wrap gap-4 text-sm">
          <Link className="underline" href="/api/agent/manifest">Agent manifest</Link>
          <Link className="underline" href="/api/x402/discovery">x402 discovery</Link>
          <Link className="underline" href="/stats?network=sepolia">Sepolia evidence</Link>
          <a className="underline" href="https://github.com/enstest1/inc_tentacle" target="_blank" rel="noreferrer">Source</a>
        </div>
      </section>
    </main>
  );
}

