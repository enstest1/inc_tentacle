"use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { useSwitchChain } from "wagmi";
import { Header } from "@/components/Header";
import { useBatch } from "@/context/BatchContext";
import { QUEUE_KEY, readQueue, scheduleDue, verifySettlement, advanceVerified, type QueueSchedule } from "@/lib/recurringQueue";
import { preparePaymentPlan } from "@/lib/paymentPlan";
import Link from "next/link";

export default function QueuePage(){
  const router=useRouter(), {switchChainAsync}=useSwitchChain(), batch=useBatch();
  const [schedules,setSchedules]=useState<QueueSchedule[]>([]);
  const [hashes,setHashes]=useState<Record<string,string>>({});
  const [message,setMessage]=useState("");
  const [checking,setChecking]=useState<string>();
  const [today,setToday]=useState("");
  useEffect(()=>{setToday(new Date().toISOString().slice(0,10));try{setSchedules(readQueue(localStorage.getItem(QUEUE_KEY)));}catch{setMessage("Could not read saved queue; no data was overwritten.");}},[]);
  function save(updated:QueueSchedule[]){localStorage.setItem(QUEUE_KEY,JSON.stringify(updated));setSchedules(updated);}
  async function confirm(s:QueueSchedule){
    setChecking(s.id);setMessage("");
    try{
      const verified=await verifySettlement(s,(hashes[s.id]??"").split(/[\s,]+/).filter(Boolean));
      const current=readQueue(localStorage.getItem(QUEUE_KEY));
      const latest=current.find(x=>x.id===s.id);
      const used=new Set(current.flatMap(x=>x.settled.flatMap(r=>r.hashes.map(h=>h.toLowerCase()))));
      if(verified.some(h=>used.has(h.toLowerCase())))throw Error("A receipt was already recorded in this queue.");
      if(!latest||JSON.stringify(latest)!==JSON.stringify(s)) throw Error("Queue changed in another tab. Refresh before settling.");
      save(current.map(x=>x.id===s.id?advanceVerified(s,verified):x));setHashes(h=>({...h,[s.id]:""}));setMessage("Settlement verified onchain. Queue advanced.");
    }catch(e){setMessage(e instanceof Error?e.message:"Verification failed.");}finally{setChecking(undefined);}
  }
  function open(s:QueueSchedule,csv:string){
    try{
      if(!batch.address||batch.address.toLowerCase()!==s.sender.toLowerCase())throw Error("Connect the schedule's approved sender wallet.");
      batch.loadPayoutBatch({chainId:s.plan.chainId,asset:s.plan.asset,csv});router.push("/");
    }catch(e){setMessage(e instanceof Error?e.message:"Unable to load batch.");}
  }
  return <main className="min-h-screen pb-16"><Header/><section className="mx-auto max-w-5xl px-4 pt-12 md:px-8"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-semibold md:text-5xl">Payout queue</h1><p className="mt-4 text-sm leading-6 text-ink-muted">Due occurrences stay pending until successful matching onchain receipts are verified. Every payment requires a wallet signature.</p></div><Link href="/automate" className="rounded-lg bg-ink-accent px-4 py-3 text-sm font-semibold text-ink-bg">Create schedule</Link></div>
    {message&&<p role="status" className="mt-5 break-words rounded-xl border border-ink-border p-4 text-sm text-ink-warning">{message}</p>}
    {!schedules.length&&<p className="mt-8 rounded-2xl border border-ink-border p-6 text-sm text-ink-muted">No saved schedules. Validate a payout plan, then add it to this browser&apos;s queue.</p>}
    <div className="mt-6 space-y-4">{schedules.map(s=>{
      const p=preparePaymentPlan(s.plan);const due=today&&scheduleDue(s,today);
      return <article key={s.id} className="rounded-2xl border border-ink-border bg-ink-surface p-5 md:p-7"><div className="flex flex-wrap justify-between gap-3"><div><h2 className="text-xl font-semibold">{s.plan.name}</h2><p className="mt-2 text-sm text-ink-muted">{p.recipients} recipients · {p.batches.length} batches · {s.plan.chainId===57073?"Ink mainnet":"Ink Sepolia"} · {s.plan.cadence}</p></div><div className="text-right"><p className="text-xl font-semibold">{p.total} {p.asset}</p><p className="text-xs text-ink-muted">{s.finished?"Completed":due?"Due now":"Upcoming"} · {s.plan.dueDate}</p></div></div>
      <p className="mt-3 break-all text-xs text-ink-muted">Approved sender: {s.sender}</p>
      {due&&!s.finished&&<div className="mt-5 border-t border-ink-border pt-5">
        {batch.isConnected&&batch.walletChainId!==s.plan.chainId&&<button type="button" className="mb-3 rounded-lg border border-ink-accent px-4 py-2 text-sm" onClick={()=>void switchChainAsync({chainId:s.plan.chainId}).catch(()=>setMessage("Network switch rejected or unavailable."))}>Switch to payout network</button>}
        <div className="flex flex-wrap gap-2">{p.batches.map(b=><button key={b.index} onClick={()=>open(s,b.csv)} type="button" className="rounded-lg border border-ink-accent px-4 py-2 text-sm">Review batch {b.index}</button>)}</div>
        <p className="mt-3 text-xs text-ink-muted">Before replaying a batch, check any earlier transaction. The next occurrence will not advance until all exact receipts are verified.</p>
        <label className="mt-5 block text-sm">Successful batch transaction hashes (in order)<textarea className="mt-2 w-full rounded-lg border border-ink-border bg-ink-bg p-3 text-xs" rows={3} value={hashes[s.id]??""} onChange={e=>setHashes(h=>({...h,[s.id]:e.target.value}))}/></label>
        <button disabled={!!checking} type="button" className="mt-3 rounded-lg bg-ink-accent px-4 py-3 text-sm text-ink-bg disabled:opacity-50" onClick={()=>void confirm(s)}>{checking===s.id?"Verifying receipts…":"Verify settlement and advance"}</button>
      </div>}
      {s.settled.length>0&&<details className="mt-4 text-xs text-ink-muted"><summary>{s.settled.length} verified occurrence(s)</summary>{s.settled.map(r=><div key={r.date} className="mt-2 break-all">{r.date} · {r.hashes.join(", ")}</div>)}</details>}
      </article>;
    })}</div><p className="mt-6 text-xs leading-6 text-ink-muted">Local browser storage is not a backup. Export plans and preserve verified receipts. The queue checks matching direct Tentacle transactions; smart-account wrappers require separate receipt reconciliation.</p></section></main>;
}
