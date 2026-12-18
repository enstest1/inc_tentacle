"use client";
import { useState } from "react";
import { isAddress, zeroAddress, type Address } from "viem";
import { makePublicClient } from "@/lib/client";
import { parseTokenIds, rewardCsv } from "@/lib/holderRewards";
const abi=[{type:"function",name:"ownerOf",stateMutability:"view",inputs:[{type:"uint256",name:"tokenId"}],outputs:[{type:"address"}]},{type:"function",name:"supportsInterface",stateMutability:"view",inputs:[{type:"bytes4",name:"interfaceId"}],outputs:[{type:"bool"}]}] as const;
const input="mt-2 w-full rounded-lg border border-ink-border bg-ink-bg p-3 text-sm";
type Result=ReturnType<typeof rewardCsv>&{block:string; chain:number; contract:string; tokenCount:number;asset:string};
export function HolderSnapshot(){
  const [chain,setChain]=useState(763373);
  const [contract,setContract]=useState("");
  const [ids,setIds]=useState("");
  const [amount,setAmount]=useState("");
  const [asset,setAsset]=useState("USDC");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [result,setResult]=useState<Result>();
  async function snapshot(){
    setBusy(true);setResult(undefined);setError("");
    try{
      if(!isAddress(contract)||contract.toLowerCase()===zeroAddress)throw Error("Provide a valid non-zero ERC-721 contract.");
      const tokenIds=parseTokenIds(ids);
      const client=makePublicClient(chain);
      const blockNumber=await client.getBlockNumber();
      const compatible=await client.readContract({address:contract,abi,functionName:"supportsInterface",args:["0x80ac58cd"],blockNumber});
      if(!compatible)throw Error("Contract does not report ERC-721 support.");
      const owners:Address[]=[];
      for(let i=0;i<tokenIds.length;i+=5){
        const group=await Promise.all(tokenIds.slice(i,i+5).map(id=>client.readContract({address:contract,abi,functionName:"ownerOf",args:[id],blockNumber})));
        owners.push(...group);
      }
      setResult({...rewardCsv(owners,amount,asset==="ETH"?18:6),block:blockNumber.toString(),chain,contract,tokenCount:tokenIds.length,asset});
    }catch(e){setError(e instanceof Error?e.message:"Unable to resolve ownership");}finally{setBusy(false);}
  }
  return <section className="mt-8 rounded-2xl border border-ink-border bg-ink-surface p-5 md:p-7">
    <h2 className="text-xl font-semibold">NFT holder snapshot</h2>
    <p className="mb-5 mt-3 text-sm leading-6 text-ink-muted">Resolve up to 100 explicit ERC-721 token IDs at one Ink block, aggregate rewards by owner, and export a payment CSV. This is not a collection-wide indexer.</p>
    <form onSubmit={e=>{e.preventDefault();void snapshot();}} className="space-y-4">
      <fieldset disabled={busy} className="space-y-4">
        <label className="block text-sm">Network<select className={input} value={chain} onChange={e=>{setChain(Number(e.target.value));setResult(undefined);}}><option value={763373}>Ink Sepolia</option><option value={57073}>Ink mainnet</option></select></label>
        <label className="block text-sm">ERC-721 contract<input required className={input} value={contract} onChange={e=>{setContract(e.target.value);setResult(undefined);}} placeholder="0x…"/></label>
        <label className="block text-sm">Token IDs (comma or whitespace separated)<textarea required className={input} value={ids} rows={3} onChange={e=>{setIds(e.target.value);setResult(undefined);}} placeholder="1, 2, 3"/></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">Reward per NFT<input required className={input} value={amount} inputMode="decimal" onChange={e=>{setAmount(e.target.value);setResult(undefined);}} placeholder="1"/></label><label className="block text-sm">Asset<select className={input} value={asset} onChange={e=>{setAsset(e.target.value);setResult(undefined);}}><option>USDC</option><option>ETH</option></select></label></div>
        <button type="submit" className="rounded-lg bg-ink-accent px-4 py-3 text-sm font-semibold text-ink-bg disabled:opacity-40">{busy?"Reading ownership…":"Resolve ownership"}</button>
      </fieldset>
    </form>
    {error&&<p role="alert" className="mt-4 max-w-full break-words text-sm text-ink-warning">{error}</p>}
    {result&&<div className="mt-5 rounded-xl border border-ink-border p-4"><p className="text-lg font-semibold">{result.total} {result.asset}</p><p className="mt-2 text-xs text-ink-muted">{result.tokenCount} tokens · {result.holders} distinct owners · Block {result.block} · Chain {result.chain}</p><p className="mt-2 text-xs text-ink-muted">Snapshot contract: {result.contract}. Recheck ownership and project eligibility before payment.</p><button type="button" className="mt-4 rounded-lg border border-ink-accent px-4 py-2 text-sm" onClick={()=>{const url=URL.createObjectURL(new Blob([result.csv],{type:"text/csv"}));const a=document.createElement("a");a.href=url;a.download="holder-rewards-"+result.chain+"-"+result.block+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Export rewards CSV</button></div>}
  </section>;
}
