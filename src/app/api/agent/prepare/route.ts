import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { prepareBatch } from "@/lib/agent";
export const runtime = "nodejs";
const schema=z.object({chainId:z.union([z.literal(57073),z.literal(763373)]),asset:z.enum(["ETH","USDC","USDCE"]),recipients:z.array(z.string().max(42)).min(1).max(50),amounts:z.array(z.string().max(80)).min(1).max(50),nativePerRecipient:z.string().max(80).optional()});
export async function POST(request: Request) {
  try {
    const raw=await request.text();
    if(new TextEncoder().encode(raw).length>20000) return NextResponse.json({error:"Request too large"},{status:413});
    return NextResponse.json(prepareBatch(schema.parse(JSON.parse(raw))),{headers:{"Cache-Control":"no-store"}});
  } catch(error) {return NextResponse.json({error:error instanceof Error?error.message:"Invalid batch request"},{status:400});}
}
