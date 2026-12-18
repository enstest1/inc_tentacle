import { NextResponse } from "next/server";
import { getAgentStats } from "@/lib/agentStats";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("chainId") ?? 57073);
  if (![57073,763373].includes(id)) return NextResponse.json({error:"Unsupported network"},{status:400});
  try { return NextResponse.json(await getAgentStats(id), {headers:{"Cache-Control":"public, max-age=30, s-maxage=30"}}); }
  catch { return NextResponse.json({error:"Public RPC activity is temporarily unavailable. Retry shortly."},{status:503}); }
}
