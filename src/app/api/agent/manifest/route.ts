import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/publicOrigin";

export function GET(request: Request) {
  const origin = getPublicOrigin(request);
  return NextResponse.json({
    name: "Tentacle",
    description: "Agent-native atomic batch payments on Ink",
    version: "2.0.0-preview",
    networks: [
      { name: "Ink", chainId: 57073, caip2: "eip155:57073", status: "live-mainnet" },
      { name: "Ink Sepolia", chainId: 763373, caip2: "eip155:763373", status: "live-testnet" },
    ],
    capabilities: ["prepare_batch", "prepare_payment_plan", "contract_info", "recent_stats", "x402_discovery"],
    endpoints: {
      prepareBatch: `${origin}/api/agent/prepare`,
      preparePlan: `${origin}/api/agent/plan`,
      stats: `${origin}/api/stats`,
      activityPage: `${origin}/stats`,
      planner: `${origin}/automate`,
      x402Discovery: `${origin}/api/x402/discovery`,
      agentDocs: `${origin}/agents`,
    },
    signing: "Tentacle never holds keys. Prepared transactions must be signed by the caller wallet.",
  });
}

