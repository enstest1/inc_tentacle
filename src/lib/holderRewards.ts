import { isAddress, getAddress, formatUnits, zeroAddress, type Address } from "viem";
import { parseAmount } from "./amounts";
const MAX_UINT=(1n<<256n)-1n;
export function parseTokenIds(raw:string):bigint[]{
  const values=raw.trim().split(/[\s,]+/);
  if(values.length<1||values.length>100) throw Error("Enter between 1 and 100 explicit token IDs");
  const ids=values.map(v=>{if(!/^\d{1,78}$/.test(v))throw Error("Expected non-negative integer token IDs");const id=BigInt(v);if(id>MAX_UINT)throw Error("Token ID exceeds uint256");return id;});
  if(new Set(ids.map(String)).size!==ids.length) throw Error("Duplicate token IDs");
  return ids;
}
export function rewardCsv(owners:readonly Address[],amount:string,decimals:number){
  if(!owners.length)throw Error("No owners");
  const each=parseAmount(amount,decimals);
  const totals=new Map<Address,bigint>();
  for(const owner of owners){
    if(!isAddress(owner)||owner.toLowerCase()===zeroAddress)throw Error("Invalid owner");
    const address=getAddress(owner);
    totals.set(address,(totals.get(address)??0n)+each);
  }
  return {holders:totals.size,total:formatUnits(each*BigInt(owners.length),decimals),csv:"address,amount\n"+Array.from(totals,([address,value])=>address+","+formatUnits(value,decimals)).join("\n")};
}
