import { NextResponse } from "next/server";
import { preparePaymentPlan } from "@/lib/paymentPlan";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const raw=await request.text();
    if(new TextEncoder().encode(raw).length>120000) return NextResponse.json({error:"Request too large"},{status:413});
    return NextResponse.json(preparePaymentPlan(JSON.parse(raw)),{headers:{"Cache-Control":"no-store"}});
  } catch(error) {return NextResponse.json({error:error instanceof Error?error.message:"Invalid plan"},{status:400});}
}
