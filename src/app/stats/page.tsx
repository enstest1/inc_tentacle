"use client";
import { useEffect, useState } from "react";
import { Header } from "@/components/Header";
import { EXPLORERS } from "@/lib/chains";
import type { getAgentStats } from "@/lib/agentStats";
type Snapshot = Awaited<ReturnType<typeof getAgentStats>>;
export default function StatsPage() {
  const [chain,setChain] = useState(57073);
  const [data,setData] = useState<Snapshot>();
  const [error,setError] = useState("");
  const [refresh,setRefresh] = useState(0);
  useEffect(() => { if(new URLSearchParams(window.location.search).get("network")==="sepolia") setChain(763373); },[]);
  useEffect(() => {
    let active = true;
    setData(undefined); setError("");
    const read = async () => {
      try {
        const r=await fetch("/api/stats?chainId="+chain,{cache:"no-store"});
        if(!r.ok) throw Error("Activity unavailable. Try refreshing.");
        const snapshot=await r.json() as Snapshot;
        if(active) {setData(snapshot);setError("");}
      } catch {if(active) setError("Could not read public RPC activity. No totals are being estimated.");}
    };
    void read(); const timer=setInterval(()=>void read(),60000);
    return ()=>{active=false;clearInterval(timer);};
  },[chain,refresh]);
  return <main className="min-h-screen pb-16"><Header/>
    <section className="mx-auto max-w-6xl px-4 pt-12 md:px-8">
      <h1 className="text-3xl font-semibold md:text-5xl">Onchain activity</h1>
      <p className="mt-4 text-sm leading-6 text-ink-muted">Verified BatchExecuted events in the latest 8,000 blocks. Not lifetime usage. Testnet never counts toward adoption.</p>
      <div className="my-6 flex flex-wrap gap-2">
        {[57073,763373].map(id=><button key={id} onClick={()=>setChain(id)} className={"rounded-lg border px-4 py-2 text-sm "+(chain===id?"border-ink-accent text-ink-text":"border-ink-border text-ink-muted")}>{id===57073?"Ink mainnet":"Sepolia testnet"}</button>)}
        <button onClick={()=>setRefresh(n=>n+1)} className="rounded-lg border border-ink-border px-4 py-2 text-sm">Refresh</button>
      </div>
      {error && <p role="alert" className="text-ink-warning">{error}</p>}
      {!data && !error && <p className="text-ink-muted">Reading public RPC…</p>}
      {data && data.chainId===chain && <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Batches",data.batches],["Recipient transfers",data.recipients],["Sender addresses",data.uniqueSenders],["ETH distributed",data.ethDistributed],...data.tokens.map(t=>[t.symbol+" distributed",t.distributed])].map(([label,value],i)=><div key={i} className="rounded-2xl border border-ink-border bg-ink-surface p-5"><p className="text-xs text-ink-muted">{label}</p><p className="mt-2 break-all text-xl font-semibold">{value}</p></div>)}
        </div>
        <p className="my-4 text-xs text-ink-muted">Blocks {data.scope.fromBlock}–{data.scope.toBlock} · Updated {new Date(data.scope.updatedAt).toLocaleString()} · {data.note}</p>
        <h2 className="mb-3 mt-10 text-xl font-semibold">Recent batches</h2>
        <div className="overflow-x-auto rounded-2xl border border-ink-border bg-ink-surface">
          {data.recent.length===0?<p className="p-5 text-sm text-ink-muted">No events in this block window.</p>:<table className="w-full text-left text-xs"><thead className="border-b border-ink-border text-ink-muted"><tr>{["Transaction","Sender","Recipients","Amount","Block"].map(x=><th key={x} className="p-3">{x}</th>)}</tr></thead><tbody>{data.recent.map(e=><tr key={e.transactionHash+":"+e.logIndex} className="border-b border-ink-border"><td className="p-3"><a className="text-ink-accent underline" href={EXPLORERS[chain]+"/tx/"+e.transactionHash} target="_blank" rel="noreferrer">{e.transactionHash.slice(0,12)}…</a></td><td className="p-3">{e.sender.slice(0,8)}…{e.sender.slice(-4)}</td><td className="p-3">{e.recipients}</td><td className="p-3">{e.amount} {e.asset}</td><td className="p-3">{e.blockNumber}</td></tr>)}</tbody></table>}
        </div>
        <h2 className="mb-3 mt-8 text-xl font-semibold">Contracts</h2>
        {data.deployments.map(d=><div key={d.label} className="mb-2 rounded-lg border border-ink-border p-4 text-sm">{d.label} · {d.deployed && d.contract?<a className="text-ink-accent underline" href={EXPLORERS[chain]+"/address/"+d.contract} target="_blank" rel="noreferrer">Explorer</a>:"Not deployed"}</div>)}
      </>}
    </section></main>;
}
