import { isAddress, zeroAddress, type Address, type Hash } from "viem";
import { z } from "zod/v4";
import { planSchema, preparePaymentPlan, type PaymentPlan } from "./paymentPlan";
import { makePublicClient } from "./client";
const hashSchema=z.string().regex(/^0x[0-9a-fA-F]{64}$/);
export const queueSchema=z.object({
  id:z.string().uuid(), sender:z.string().refine(a=>isAddress(a)&&a.toLowerCase()!==zeroAddress),
  plan:planSchema, anchorDay:z.number().int().min(1).max(31), finished:z.boolean(),
  settled:z.array(z.object({date:z.string(),hashes:z.array(hashSchema).min(1).max(10)})).max(500),
});
export type QueueSchedule=z.infer<typeof queueSchema>;
export function createSchedule(plan:PaymentPlan,sender:string,id:string):QueueSchedule {
  preparePaymentPlan(plan);
  return queueSchema.parse({id,sender,plan,anchorDay:Number(plan.dueDate.slice(8,10)),finished:false,settled:[]});
}
export function scheduleDue(schedule:QueueSchedule,today:string) {
  return !schedule.finished&&schedule.plan.dueDate<=today;
}
export function nextOccurrence(schedule:QueueSchedule):string|null {
  const next=preparePaymentPlan(schedule.plan).nextDue;
  if(!next||schedule.plan.cadence!=="monthly") return next;
  const d=new Date(next+"T00:00:00Z");
  const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  d.setUTCDate(Math.min(last,schedule.anchorDay));
  return d.toISOString().slice(0,10);
}
export async function verifySettlement(schedule:QueueSchedule,rawHashes:string[],now=new Date()) {
  queueSchema.parse(schedule);
  if(!scheduleDue(schedule,now.toISOString().slice(0,10))) throw Error("This occurrence is not due or already completed.");
  const prepared=preparePaymentPlan(schedule.plan);
  const hashes=rawHashes.map(h=>hashSchema.parse(h.trim()).toLowerCase() as Hash);
  const historical=new Set(schedule.settled.flatMap(r=>r.hashes.map(h=>h.toLowerCase())));
  if(hashes.length!==prepared.batches.length||new Set(hashes).size!==hashes.length||hashes.some(h=>historical.has(h))) throw Error("Supply one distinct, unused transaction hash per batch in order.");
  if(schedule.settled.length>=500)throw Error("History limit reached; archive verified history before creating a new schedule.");
  const client=makePublicClient(schedule.plan.chainId);
  const dueSeconds=BigInt(Math.floor(Date.parse(schedule.plan.dueDate+"T00:00:00Z")/1000));
  for(let i=0;i<hashes.length;i++){
    const hash=hashes[i], expected=prepared.batches[i].prepared.transaction;
    const [tx,receipt]=await Promise.all([client.getTransaction({hash}),client.getTransactionReceipt({hash})]);
    if(receipt.status!=="success"||tx.from.toLowerCase()!==schedule.sender.toLowerCase()||tx.to?.toLowerCase()!==expected.to.toLowerCase()||tx.input.toLowerCase()!==expected.data.toLowerCase()||tx.value!==BigInt(expected.value))throw Error("Batch "+(i+1)+" does not match the successful expected sender, destination, calldata and value.");
    const block=await client.getBlock({blockNumber:receipt.blockNumber});
    if(block.timestamp<dueSeconds)throw Error("Batch "+(i+1)+" predates this occurrence.");
    const head=await client.getBlockNumber();
    if(head<receipt.blockNumber+2n)throw Error("Wait for at least three block confirmations before recording settlement.");
  }
  return hashes;
}
export function advanceVerified(schedule:QueueSchedule,hashes:Hash[]):QueueSchedule {
  const next=nextOccurrence(schedule);
  return queueSchema.parse({...schedule,plan:{...schedule.plan,dueDate:next??schedule.plan.dueDate},finished:next===null,settled:[...schedule.settled,{date:schedule.plan.dueDate,hashes}]});
}
export const QUEUE_KEY="tentacle:queue:v1";
export function readQueue(raw:string|null):QueueSchedule[] {return raw?z.array(queueSchema).max(100).parse(JSON.parse(raw)):[];}
export function scheduleSender(schedule:QueueSchedule):Address {return schedule.sender as Address;}
