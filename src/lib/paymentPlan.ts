import { z } from "zod/v4";
import { formatUnits } from "viem";
import { parseCsv, assertCsvSize } from "./csv";
import { parseAmount } from "./amounts";
import { findDeployment } from "./deployments";
import { prepareBatch } from "./agent";

export const planSchema = z.object({
  name: z.string().trim().min(1).max(100),
  purpose: z.enum(["payroll","contributors","holder-rewards","treasury","agent-funding","other"]),
  chainId: z.union([z.literal(57073),z.literal(763373)]),
  asset: z.enum(["ETH","USDC","USDCE"]),
  csv: z.string().max(102400),
  budget: z.string().max(80),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cadence: z.enum(["once","weekly","biweekly","monthly"]),
});
export type PaymentPlan = z.infer<typeof planSchema>;
export function nextDueDate(date: string, cadence: PaymentPlan["cadence"]): string | null {
  const d = new Date(date+"T00:00:00Z");
  if (!Number.isFinite(d.valueOf()) || d.toISOString().slice(0,10) !== date) throw Error("Invalid UTC due date");
  if (cadence==="once") return null;
  if (cadence==="monthly") {
    const day=d.getUTCDate();
    d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+1);
    const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
    d.setUTCDate(Math.min(day,last));
  } else d.setUTCDate(d.getUTCDate()+(cadence==="weekly"?7:14));
  return d.toISOString().slice(0,10);
}
export function preparePaymentPlan(raw: unknown) {
  const plan=planSchema.parse(raw);
  const nextDue=nextDueDate(plan.dueDate,plan.cadence);
  assertCsvSize(new TextEncoder().encode(plan.csv).length);
  const deployment=findDeployment(plan.chainId,plan.asset);
  if(!deployment || /^0x0{40}$/.test(deployment.tentacle)) throw Error("Asset is not deployed on this network");
  const decimals=plan.asset==="ETH"?18:deployment.tokenDecimals;
  const parsed=parseCsv(plan.csv,{mode:"custom",decimals,maxRecipients:500});
  if(parsed.issues.length) throw Error(parsed.issues.map(i=>"Line "+i.line+": "+i.message).slice(0,10).join("; "));
  if(!parsed.rows.length) throw Error("Add at least one recipient");
  const budget=parseAmount(plan.budget,decimals);
  const total=parsed.rows.reduce((sum,r)=>sum+(r.amount??0n),0n);
  if(total>budget) throw Error("Payout total exceeds the approved asset budget");
  const batches=[];
  for(let i=0;i<parsed.rows.length;i+=50){
    const rows=parsed.rows.slice(i,i+50);
    const amounts=rows.map(r=>formatUnits(r.amount!,decimals));
    const recipients=rows.map(r=>r.address);
    batches.push({index:batches.length+1,csv:"address,amount\n"+recipients.map((a,j)=>a+","+amounts[j]).join("\n"),prepared:prepareBatch({chainId:plan.chainId,asset:plan.asset,recipients,amounts})});
  }
  return { name:plan.name,purpose:plan.purpose,chainId:plan.chainId,asset:plan.asset,dueDate:plan.dueDate,cadence:plan.cadence,nextDue,recipients:parsed.rows.length,budget:formatUnits(budget,decimals),total:formatUnits(total,decimals),batches,note:"Unsigned drafts. Each batch needs separate wallet review/signature; multiple batches are not atomic together. Budget excludes network fees. No execution or automatic recurrence." };
}
