"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect,useState } from "react";
import { useAccount,useSwitchChain,useWalletClient } from "wagmi";
import { formatEther,type Hash } from "viem";
import { Header } from "@/components/Header";
import { abyssArt,PREVIEW_SEED } from "@/lib/abyssArt";
import { abyssAbi,ABYSS_CHAIN_ID,ABYSS_PLANNED_SUPPLY,configuredMint,readAbyss } from "@/lib/abyssMint";
import { makePublicClient } from "@/lib/client";
import { inkSepolia } from "@/lib/chains";
type MintState=Awaited<ReturnType<typeof readAbyss>>;
function Art({seed,id}:{seed:typeof PREVIEW_SEED;id:bigint}){
 const a=abyssArt(seed,id);
 return <Image unoptimized src={"data:image/svg+xml,"+encodeURIComponent(a.svg)} width={400} height={400} alt={"Generated Abyss signal "+id+" in "+a.spectrum} className="aspect-square w-full rounded-2xl border border-ink-border object-contain"/>;
}
export default function MintPage(){
  const {address,chainId,isConnected}=useAccount(),{switchChainAsync}=useSwitchChain(),{data:wallet}=useWalletClient();
  const [preview,setPreview]=useState(1n),[quantity,setQuantity]=useState(1),[mint,setMint]=useState<MintState>(),[error,setError]=useState(""),[busy,setBusy]=useState(false),[hash,setHash]=useState<Hash>(),[confirmed,setConfirmed]=useState(false);
  const [ownerHash,setOwnerHash]=useState<Hash>();
  const configured=!!configuredMint();
  useEffect(()=>{let active=true;if(configured)void readAbyss(address).then(s=>{if(active){setMint(s);setError("");}}).catch(e=>{if(active){setMint(undefined);setError(e instanceof Error?e.message:"Unable to verify mint.");}});return()=>{active=false;};},[address,configured]);
  const art=abyssArt(mint?.seed??PREVIEW_SEED,preview);
  const available=mint?Number(mint.maxSupply-mint.totalSupply):0;
  const remaining=mint?Number(mint.limit-mint.minted):0;
  const isOwner=!!(address&&mint&&address.toLowerCase()===mint.owner.toLowerCase());
  const canMint=!!(mint?.open&&isConnected&&chainId===ABYSS_CHAIN_ID&&wallet&&address&&quantity<=available&&quantity<=remaining&&!busy&&!hash);
  async function runMint(){
    if(!canMint||!address||!wallet||!mint)return;
    setBusy(true);setError("");
    try{
      const fresh=await readAbyss(address);
      if(!fresh.open||fresh.price!==mint.price||fresh.address!==mint.address||fresh.maxSupply-fresh.totalSupply<BigInt(quantity)||fresh.limit-fresh.minted<BigInt(quantity))throw Error("Mint configuration or availability changed. Refresh and review.");
      if(wallet.chain?.id!==ABYSS_CHAIN_ID||wallet.account?.address.toLowerCase()!==address.toLowerCase())throw Error("Wallet/network mismatch");
      const client=makePublicClient(ABYSS_CHAIN_ID);
      const {request}=await client.simulateContract({address:fresh.address,abi:abyssAbi,functionName:"mint",args:[BigInt(quantity)],value:fresh.price*BigInt(quantity),account:address});
      const tx=await wallet.writeContract({...request,chain:inkSepolia,account:address});
      setHash(tx);
      const receipt=await client.waitForTransactionReceipt({hash:tx,confirmations:2});
      if(receipt.status!=="success")throw Error("Mint reverted. Check the transaction before retrying.");
      setConfirmed(true);setMint(await readAbyss(address));
    }catch(e){setError(e instanceof Error?e.message:"Mint unavailable. Check the wallet before retrying.");}finally{setBusy(false);}
  }
  async function changeMintStatus(open:boolean){
    if(!isOwner||!wallet||!address||chainId!==ABYSS_CHAIN_ID||!mint||busy)return;
    setBusy(true);setError("");setOwnerHash(undefined);
    try{
      const fresh=await readAbyss(address);
      if(fresh.open===open||fresh.owner.toLowerCase()!==address.toLowerCase()||wallet.chain?.id!==ABYSS_CHAIN_ID||wallet.account?.address.toLowerCase()!==address.toLowerCase())throw Error("Mint status, owner or wallet network changed. Refresh and review.");
      const client=makePublicClient(ABYSS_CHAIN_ID);
      const {request}=await client.simulateContract({address:fresh.address,abi:abyssAbi,functionName:"setMintOpen",args:[open],account:address});
      const tx=await wallet.writeContract({...request,chain:inkSepolia,account:address});setOwnerHash(tx);
      const receipt=await client.waitForTransactionReceipt({hash:tx,confirmations:2});
      if(receipt.status!=="success")throw Error("Owner action reverted. Check your wallet.");
      setMint(await readAbyss(address));
    }catch(e){setError(e instanceof Error?e.message:"Owner action failed.");}finally{setBusy(false);}
  }
  return <main className="min-h-screen pb-16"><Header/><section className="mx-auto max-w-6xl px-4 py-12 md:px-8">
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] lg:items-center">
    <div><Art seed={mint?.seed??PREVIEW_SEED} id={preview}/><div className="mt-3 flex items-center justify-between gap-3"><button disabled={preview===1n} className="rounded-lg border border-ink-border px-4 py-2 text-sm disabled:opacity-40" onClick={()=>setPreview(p=>p-1n)}>Previous</button><p className="text-xs text-ink-muted">Signal #{preview.toString()} · {art.spectrum} · {art.tendrils} tendrils</p><button disabled={preview===ABYSS_PLANNED_SUPPLY} className="rounded-lg border border-ink-border px-4 py-2 text-sm disabled:opacity-40" onClick={()=>setPreview(p=>p+1n)}>Next</button></div></div>
    <div><p className="text-xs uppercase tracking-[0.24em] text-ink-muted">Generative art on Ink</p><h1 className="mt-4 text-5xl font-semibold tracking-tight md:text-7xl">ABYSS<span className="text-ink-accent">.</span></h1>
    <p className="mt-4 text-sm leading-7 text-ink-muted">Mathematical currents, luminous tentacles and deterministic signals. Every image is generated from code; the same seed and token ID reproduce the same artwork.</p>
    <div className="mt-8 rounded-2xl border border-ink-border bg-ink-surface p-6">
      <h2 className="text-xl font-semibold">{mint?.open?"Ink Sepolia test mint":mint?"Ink Sepolia test mint · Closed":"Collection preview"}</h2>
      {!configured&&<p className="mt-3 text-sm leading-6 text-ink-muted">1,024 unique generative signals are planned for a free Ink Sepolia test mint (network gas applies). No deployed mint is configured or open yet. Preview signals are not reserved or owned.</p>}
      {configured&&!mint&&!error&&<p className="mt-3 text-sm text-ink-muted">Verifying configured testnet contract…</p>}
      {mint&&<><p className="mt-3 text-sm text-ink-muted">{mint.totalSupply.toString()} / {mint.maxSupply.toString()} minted · {formatEther(mint.price)} test ETH each</p><p className="mt-2 text-xs text-ink-muted">Wallet limit: {mint.limit.toString()} · Verified Ink Sepolia contract</p><a target="_blank" rel="noreferrer" className="mt-2 block break-all text-xs text-ink-accent underline" href={"https://explorer-sepolia.inkonchain.com/address/"+mint.address}>View contract</a><label className="mt-4 block text-sm">Quantity<select disabled={busy||!!hash} value={quantity} onChange={e=>setQuantity(Number(e.target.value))} className="mt-2 w-full rounded-lg border border-ink-border bg-ink-bg p-3">{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label><p className="mt-3 text-sm">Total: {formatEther(mint.price*BigInt(quantity))} test ETH + gas</p></>}
      {mint&&(mint.open||isOwner)&&isConnected&&chainId!==ABYSS_CHAIN_ID&&<button className="mt-4 w-full rounded-lg border border-ink-accent p-3 text-sm" onClick={()=>void switchChainAsync({chainId:ABYSS_CHAIN_ID}).catch(()=>setError("Network switch unavailable."))}>Switch to Ink Sepolia</button>}
      <button onClick={()=>void runMint()} type="button" disabled={!canMint} className="mt-5 w-full rounded-lg bg-ink-accent p-3 text-sm font-semibold text-ink-bg disabled:cursor-not-allowed disabled:opacity-40">{busy?"Waiting for wallet / testnet confirmation…":confirmed?"Test mint confirmed":mint?.open?isConnected?"Review test mint":"Connect wallet above":mint?"Mint not open":"Mint unavailable"}</button>
      {isOwner&&mint&&<div className="mt-5 border-t border-ink-border pt-4"><p className="text-sm font-semibold">Collection owner controls</p><p className="mt-2 text-xs text-ink-muted">Testnet only. Opening enables up to 3 free mints per wallet; closing pauses future mints. Wallet confirmation and test ETH gas are required.</p><button type="button" disabled={busy||chainId!==ABYSS_CHAIN_ID||!wallet} className="mt-3 w-full rounded-lg border border-ink-accent p-3 text-sm disabled:opacity-40" onClick={()=>void changeMintStatus(!mint.open)}>{mint.open?"Review closing test mint":"Review opening free test mint"}</button>{ownerHash&&<a className="mt-2 block break-all text-xs text-ink-accent underline" href={"https://explorer-sepolia.inkonchain.com/tx/"+ownerHash} target="_blank" rel="noreferrer">View owner transaction</a>}</div>}
      {hash&&<a className="mt-3 block break-all text-xs text-ink-accent underline" href={"https://explorer-sepolia.inkonchain.com/tx/"+hash} target="_blank" rel="noreferrer">View testnet transaction</a>}
      {error&&<p role="alert" className="mt-3 break-words text-xs text-ink-warning">{error}</p>}
    </div><Link href="/" className="mt-5 inline-block text-sm text-ink-accent underline">Return to payments</Link></div>
    </div><h2 className="mt-12 text-xl font-semibold">Signal studies</h2><div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">{[11n,27n,42n,68n].map(id=><button key={id.toString()} onClick={()=>setPreview(id)}><Art seed={mint?.seed??PREVIEW_SEED} id={id}/><span className="mt-2 block text-xs text-ink-muted">Signal {id.toString()}</span></button>)}</div>
    <p className="mt-6 text-xs text-ink-muted">Concept art and testnet-only mint interface. No promise of NFT returns, rewards or a mainnet release.</p>
  </section></main>;
}
