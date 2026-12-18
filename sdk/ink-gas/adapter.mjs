/** Opt-in local integration for a caller-owned EntryPoint v0.7 smart account.
 * No server keys, no delegation, no automatic approval, no automatic retry. */
import { readFileSync } from "node:fs";
import { defineChain,http,encodeFunctionData,erc20Abi,isAddress,getAddress,keccak256,zeroAddress } from "viem";
import { createBundlerClient } from "viem/account-abstraction";
import { INK_PUBLIC_PAYMASTER,INK_PAYMENT_TOKENS,createInkPublicPaymasterClient,createInkViemPaymaster,getPublicPaymasterAccountState,encodePublicPaymasterApproval } from "@hellomoon/ink-paymaster";
const deployed=JSON.parse(readFileSync(new URL("../../deployments/ink-mainnet.json",import.meta.url),"utf8")).deployments.find(d=>d.label==="USDC");
const abi=[{type:"function",name:"batchToken",stateMutability:"nonpayable",inputs:[{name:"recipients",type:"address[]"},{name:"amounts",type:"uint256[]"}],outputs:[]},{type:"function",name:"TOKEN",stateMutability:"view",inputs:[],outputs:[{type:"address"}]}];
const rpc="https://rpc-gel.inkonchain.com";
const chain=defineChain({id:57073,name:"Ink",nativeCurrency:{name:"Ether",symbol:"ETH",decimals:18},rpcUrls:{default:{http:[rpc]}}});
const UINT_MAX=(1n<<256n)-1n;
function decimal(value){
  if(typeof value!=="string"||!/^\d+(\.\d{1,6})?$/.test(value)||value.length>80)throw Error("Use a positive USDC decimal with at most six places.");
  const [whole,fraction=""]=value.split(".");
  const amount=BigInt(whole)*1000000n+BigInt(fraction.padEnd(6,"0"));
  if(amount<=0n||amount>UINT_MAX)throw Error("Invalid USDC amount.");return amount;
}
export function validateBatch({recipients,amounts,maxFee,sender,idempotencyKey}){
  if(!isAddress(sender)||sender.toLowerCase()===zeroAddress)throw Error("Invalid sender");
  if(!Array.isArray(recipients)||!Array.isArray(amounts)||!recipients.length||recipients.length>50||recipients.length!==amounts.length)throw Error("Between 1 and 50 matching recipients and amounts required.");
  if(typeof idempotencyKey!=="string"||!/^[-a-zA-Z0-9_:]{8,100}$/.test(idempotencyKey))throw Error("Use a stable, unique logical payout ID.");
  const wallets=recipients.map(r=>{if(!isAddress(r))throw Error("Invalid recipient");const a=getAddress(r);if([zeroAddress,sender,deployed.tentacle,deployed.token].some(b=>b.toLowerCase()===a.toLowerCase()))throw Error("Invalid recipient target");return a;});
  if(new Set(wallets.map(x=>x.toLowerCase())).size!==wallets.length)throw Error("Duplicate recipients");
  const values=amounts.map(decimal),total=values.reduce((sum,n)=>sum+n,0n),ceiling=decimal(maxFee);
  if(total+ceiling>UINT_MAX)throw Error("Amount overflow");
  return {wallets,values,total,ceiling,idempotencyKey};
}
export async function createPrepaidBatchSession({publicClient,account,recipients,amounts,maxFee,idempotencyKey}){
  if(account?.entryPoint?.version!=="0.7"||account?.client?.chain?.id!==57073||await publicClient.getChainId()!==57073)throw Error("An Ink Mainnet EntryPoint v0.7 smart account is required.");
  const draft=validateBatch({recipients,amounts,maxFee,sender:account.address,idempotencyKey});
  const token=INK_PAYMENT_TOKENS.USDC;
  if(INK_PUBLIC_PAYMASTER.chainId!==57073||token.address.toLowerCase()!==deployed.token.toLowerCase())throw Error("Official SDK token or chain does not match the verified Tentacle deployment.");
  const code=await publicClient.getCode({address:deployed.tentacle});
  if(!code||keccak256(code)!==deployed.runtimeBytecodeHash)throw Error("Tentacle runtime bytecode mismatch.");
  const actualToken=await publicClient.readContract({address:deployed.tentacle,abi,functionName:"TOKEN"});
  if(actualToken.toLowerCase()!==token.address.toLowerCase())throw Error("Tentacle token mismatch");
  const state=await getPublicPaymasterAccountState(publicClient,account.address,INK_PUBLIC_PAYMASTER,token.symbol);
  if(state.tokenBalance<draft.total+draft.ceiling)throw Error("Insufficient USDC for payout plus maximum gas reimbursement.");
  const service=createInkPublicPaymasterClient();
  const ownerPaidSetup=state.paymasterAllowance<draft.ceiling?{
    to:token.address,value:0n,data:encodePublicPaymasterApproval(draft.ceiling)
  }:null;
  if(ownerPaidSetup)return {status:"needs-paymaster-approval",account:account.address,maximumGasReimbursementBaseUnits:draft.ceiling.toString(),approvalCall:ownerPaidSetup,note:"Review and send this finite approval separately using the smart account's own ETH. It has not been submitted. Recreate this session after confirmation."};
  const allowance=await publicClient.readContract({address:token.address,abi:erc20Abi,functionName:"allowance",args:[account.address,deployed.tentacle]});
  const calls=[];
  if(allowance!==draft.total)calls.push({to:token.address,value:0n,data:encodeFunctionData({abi:erc20Abi,functionName:"approve",args:[deployed.tentacle,draft.total]})});
  calls.push({to:deployed.tentacle,value:0n,data:encodeFunctionData({abi,functionName:"batchToken",args:[draft.wallets,draft.values]})});
  const summary=Object.freeze({chainId:57073,sender:account.address,contract:deployed.tentacle,asset:"USDC",payoutBaseUnits:draft.total.toString(),maximumGasReimbursementBaseUnits:draft.ceiling.toString(),maximumCombinedBaseUnits:(draft.total+draft.ceiling).toString(),recipients:Object.freeze(draft.wallets.map((address,i)=>Object.freeze({address,amountBaseUnits:draft.values[i].toString()}))),idempotencyKey:draft.idempotencyKey,includesFiniteAllowance:allowance!==draft.total});
  const bundler=createBundlerClient({account,chain,client:publicClient,transport:http(service.bundlerUrl),paymaster:createInkViemPaymaster(service),paymasterContext:{token:token.symbol,maxTokenCost:draft.ceiling,idempotencyKey:draft.idempotencyKey}});
  let attempted=false;
  return {status:"ready-for-review",summary,
    async submit(confirm){
      if(attempted)throw Error("Session already attempted; reconcile prior status before retry.");
      if(typeof confirm!=="function"||await confirm(summary)!==true)throw Error("Explicit wallet-owner approval required.");
      const current=await getPublicPaymasterAccountState(publicClient,account.address,INK_PUBLIC_PAYMASTER,token.symbol);
      if(current.tokenBalance<draft.total+draft.ceiling||current.paymasterAllowance<draft.ceiling)throw Error("Balance or paymaster allowance changed. Review a fresh session.");
      const currentAllowance=await publicClient.readContract({address:token.address,abi:erc20Abi,functionName:"allowance",args:[account.address,deployed.tentacle]});
      if(currentAllowance!==allowance)throw Error("Tentacle allowance changed. Review a fresh session.");
      attempted=true;
      const userOperationHash=await bundler.sendUserOperation({calls});
      return {userOperationHash,async wait(){const receipt=await bundler.waitForUserOperationReceipt({hash:userOperationHash});if(!receipt.success)throw Error("Operation reverted; inspect receipt before retry.");return receipt;}};
    }
  };
}
