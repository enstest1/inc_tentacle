"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
import { createSchedule, readQueue, QUEUE_KEY } from "@/lib/recurringQueue";
import { useBatch } from "@/context/BatchContext";
import { Header } from "@/components/Header";
import { preparePaymentPlan, type PaymentPlan } from "@/lib/paymentPlan";
type Result=ReturnType<typeof preparePaymentPlan>;
const input="w-full rounded-lg border border-ink-border bg-ink-bg px-3 py-3 text-sm text-ink-text";
const initial:PaymentPlan={name:"",purpose:"contributors",chainId:763373,asset:"USDC",csv:"address,amount\n",budget:"",dueDate:"",cadence:"once"};
const key="tentacle:plan:v2";
function download(name:string,content:string,type:string) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function Automate(){
  const {address}=useBatch();
  const [sender,setSender]=useState("");
  const [plan,setPlan]=useState(initial);
  const [result,setResult]=useState<Result>();
  const [status,setStatus]=useState("");
  const [saved,setSaved]=useState(false);
  useEffect(()=>{try{const raw=localStorage.getItem(key);if(raw){setPlan(JSON.parse(raw));setSaved(true);}}catch{/* Browser storage is optional. */}},[]);
  function change<K extends keyof PaymentPlan>(k:K,v:PaymentPlan[K]) {setPlan(p=>({...p,[k]:v}));setResult(undefined);setStatus("");setSaved(false);}
  function preview(){try{setResult(preparePaymentPlan(plan));setStatus("");}catch(e){setResult(undefined);setStatus(e instanceof Error?e.message:"Invalid plan");}}
  return <main className="min-h-screen pb-16"><Header/><section className="mx-auto max-w-5xl px-4 pt-10 md:px-8">
    <h1 className="text-3xl font-semibold md:text-5xl">Tentacle Automate</h1><p className="mt-4 text-sm leading-6 text-ink-muted">Plan repeatable payroll, contributor payments, treasury funding and rewards. Prepare batches locally; nothing moves until you approve in your wallet.</p>
    <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form className="space-y-5 rounded-2xl border border-ink-border bg-ink-surface p-5 md:p-7" onSubmit={e=>{e.preventDefault();preview();}}>
      <label className="block text-sm">Plan name<input required className={input+" mt-2"} value={plan.name} maxLength={100} onChange={e=>change("name",e.target.value)} placeholder="December contributor payouts"/></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm">Purpose<select className={input+" mt-2"} value={plan.purpose} onChange={e=>change("purpose",e.target.value as PaymentPlan["purpose"])}>{[["payroll","Payroll"],["contributors","Contributors"],["holder-rewards","NFT holder rewards"],["treasury","Treasury"],["agent-funding","Agent funding"],["other","Other legitimate payment"]].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
        <label className="text-sm">Network<select className={input+" mt-2"} value={plan.chainId} onChange={e=>change("chainId",Number(e.target.value) as PaymentPlan["chainId"])}><option value={763373}>Ink Sepolia (testnet)</option><option value={57073}>Ink mainnet (real funds)</option></select></label>
        <label className="text-sm">Asset<select className={input+" mt-2"} value={plan.asset} onChange={e=>change("asset",e.target.value as PaymentPlan["asset"])}><option>USDC</option><option>ETH</option></select></label>
        <label className="text-sm">Maximum asset budget<input required className={input+" mt-2"} value={plan.budget} onChange={e=>change("budget",e.target.value)} placeholder="100" inputMode="decimal"/></label>
        <label className="text-sm">Due date (UTC)<input required type="date" className={input+" mt-2"} value={plan.dueDate} onChange={e=>change("dueDate",e.target.value)}/></label>
        <label className="text-sm">Repeat cadence<select className={input+" mt-2"} value={plan.cadence} onChange={e=>change("cadence",e.target.value as PaymentPlan["cadence"])}><option value="once">One time</option><option value="weekly">Weekly</option><option value="biweekly">Every two weeks</option><option value="monthly">Monthly</option></select></label>
      </div>
      <label className="block text-sm">Recipients (CSV: address,amount)<textarea required rows={8} spellCheck={false} className={input+" mt-2"} value={plan.csv} onChange={e=>change("csv",e.target.value)}/></label>
      <p className="text-xs text-ink-muted">Up to 500 verified, distinct addresses. Imported data stays in this browser during planning. Save only on a trusted device.</p>
      <div className="flex flex-wrap gap-3"><button type="submit" className="rounded-lg bg-ink-accent px-5 py-3 text-sm font-semibold text-ink-bg">Validate & prepare</button><button type="button" className="rounded-lg border border-ink-border px-4 py-3 text-sm" onClick={()=>{try{localStorage.setItem(key,JSON.stringify(plan));setSaved(true);}catch{setStatus("Browser storage unavailable.");}}}>{saved?"Saved locally":"Save draft locally"}</button><button type="button" className="rounded-lg border border-ink-border px-4 py-3 text-sm" onClick={()=>{try{localStorage.removeItem(key);}catch{/* Browser storage is optional. */}setPlan(initial);setSaved(false);setResult(undefined);setStatus("");}}>Clear</button></div>
      {status&&<p role="alert" className="break-words text-sm text-ink-warning">{status}</p>}
      </form>
      <aside className="space-y-4">
      <div className="rounded-2xl border border-ink-border bg-ink-surface p-5"><h2 className="font-semibold">Approval queue</h2>
      {result?<><p className="mt-4 text-2xl font-semibold">{result.total} {result.asset}</p><p className="mt-2 text-sm text-ink-muted">{result.recipients} recipients · {result.batches.length} unsigned batches</p><p className="mt-3 text-xs text-ink-muted">Due {result.dueDate} UTC. {result.nextDue?"Next suggested date "+result.nextDue+" UTC.":"One-time plan."}</p>
      <label className="mt-4 block text-xs text-ink-muted">Expected sender wallet<input className={input+" mt-2"} value={sender||address||""} onChange={e=>setSender(e.target.value)} placeholder="0x…"/></label>
      <button type="button" className="mt-3 w-full rounded-lg bg-ink-accent px-3 py-3 text-sm font-semibold text-ink-bg" onClick={()=>{try{const schedule=createSchedule(plan,sender||address||"",crypto.randomUUID());const existing=readQueue(localStorage.getItem(QUEUE_KEY));if(existing.length>=100)throw Error("Queue is full");if(existing.some(s=>!s.finished&&s.sender.toLowerCase()===schedule.sender.toLowerCase()&&JSON.stringify(s.plan)===JSON.stringify(schedule.plan)))throw Error("This exact active schedule already exists.");localStorage.setItem(QUEUE_KEY,JSON.stringify([...existing,schedule]));setStatus("Saved to your payout queue.");}catch(e){setStatus(e instanceof Error?e.message:"Unable to save schedule");}}}>Add to payout queue</button>
      <Link className="mt-3 block text-center text-sm text-ink-accent underline" href="/queue">Open payout queue</Link>
      <Link className="mt-3 block text-center text-xs text-ink-muted underline" href="/gas">Explore smart-account gas payments</Link>
      <button className="mt-5 w-full rounded-lg border border-ink-accent px-3 py-3 text-sm" type="button" onClick={()=>download("tentacle-payment-plan.json",JSON.stringify(result,null,2),"application/json")}>Export unsigned plan</button>
      {result.batches.map(b=><button key={b.index} type="button" className="mt-2 w-full rounded-lg border border-ink-border px-3 py-2 text-sm" onClick={()=>download("tentacle-batch-"+b.index+".csv",b.csv,"text/csv")}>Batch {b.index} · Download CSV</button>)}
      <Link className="mt-4 block text-center text-sm text-ink-accent underline" href="/">Open sender to import CSV</Link></>:<p className="mt-3 text-sm text-ink-muted">Validate a plan to see its budget, due date and downloadable batches.</p>}
      </div><p className="rounded-xl border border-ink-border p-4 text-xs leading-6 text-ink-muted">Recurring dates advance only after verified receipts. No unattended signing, artificial transaction volume or automatic payment dispatch. Fees are extra. Review each batch separately.</p>
      </aside></div>
  </section></main>;
}
