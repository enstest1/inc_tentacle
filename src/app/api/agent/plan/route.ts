import { boundedJson, RequestTooLarge } from "@/lib/boundedJson";
import { NextResponse } from "next/server";
import { preparePaymentPlan } from "@/lib/paymentPlan";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body=await boundedJson(request,120000);
    return NextResponse.json(preparePaymentPlan(body),{headers:{"Cache-Control":"no-store"}});
  } catch(error) {return NextResponse.json({error:error instanceof Error?error.message:"Invalid plan"},{status:error instanceof RequestTooLarge?413:400});}
}
