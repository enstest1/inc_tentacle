import { isAddress, keccak256, type Address, type Hex } from "viem";
import { makePublicClient } from "./client";
export const abyssAbi=[
 {type:"function",name:"owner",stateMutability:"view",inputs:[],outputs:[{type:"address"}]},
 {type:"function",name:"treasury",stateMutability:"view",inputs:[],outputs:[{type:"address"}]},
 {type:"function",name:"setMintOpen",stateMutability:"nonpayable",inputs:[{name:"open",type:"bool"}],outputs:[]},
 {type:"function",name:"mint",stateMutability:"payable",inputs:[{name:"quantity",type:"uint256"}],outputs:[]},
 {type:"function",name:"maxSupply",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
 {type:"function",name:"totalSupply",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
 {type:"function",name:"mintPrice",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
 {type:"function",name:"walletLimit",stateMutability:"view",inputs:[],outputs:[{type:"uint256"}]},
 {type:"function",name:"mintOpen",stateMutability:"view",inputs:[],outputs:[{type:"bool"}]},
 {type:"function",name:"collectionSeed",stateMutability:"view",inputs:[],outputs:[{type:"bytes32"}]},
 {type:"function",name:"mintedBy",stateMutability:"view",inputs:[{name:"minter",type:"address"}],outputs:[{type:"uint256"}]},
] as const;
export const ABYSS_CHAIN_ID=763373;
export const ABYSS_PLANNED_SUPPLY=1024n;
export const mintAddress=process.env.NEXT_PUBLIC_ABYSS_SEPOLIA_ADDRESS;
export const mintCodeHash=process.env.NEXT_PUBLIC_ABYSS_SEPOLIA_CODE_HASH;
export const expectedOwner=process.env.NEXT_PUBLIC_ABYSS_OWNER;
export function configuredMint():Address|undefined{
  return mintAddress&&isAddress(mintAddress)&&!/^0x0{40}$/.test(mintAddress)&&mintCodeHash&&/^0x[0-9a-f]{64}$/i.test(mintCodeHash)&&expectedOwner&&isAddress(expectedOwner)?mintAddress:undefined;
}
export async function readAbyss(account?:Address){
  const address=configuredMint();
  if(!address)throw Error("Testnet contract not configured.");
  const client=makePublicClient(ABYSS_CHAIN_ID);
  const code=await client.getCode({address});
  if(!code||keccak256(code).toLowerCase()!==mintCodeHash?.toLowerCase())throw Error("Mint contract runtime bytecode mismatch.");
  const [maxSupply,totalSupply,price,limit,open,seed,minted,owner,treasury]=await Promise.all([
    client.readContract({address,abi:abyssAbi,functionName:"maxSupply"}),
    client.readContract({address,abi:abyssAbi,functionName:"totalSupply"}),
    client.readContract({address,abi:abyssAbi,functionName:"mintPrice"}),
    client.readContract({address,abi:abyssAbi,functionName:"walletLimit"}),
    client.readContract({address,abi:abyssAbi,functionName:"mintOpen"}),
    client.readContract({address,abi:abyssAbi,functionName:"collectionSeed"}),
    account?client.readContract({address,abi:abyssAbi,functionName:"mintedBy",args:[account]}):Promise.resolve(0n),
    client.readContract({address,abi:abyssAbi,functionName:"owner"}),
    client.readContract({address,abi:abyssAbi,functionName:"treasury"}),
  ]);
  if(maxSupply!==ABYSS_PLANNED_SUPPLY||price!==0n||totalSupply>maxSupply||limit!==3n||minted>limit||owner.toLowerCase()!==expectedOwner?.toLowerCase()||treasury.toLowerCase()!==expectedOwner?.toLowerCase())throw Error("Invalid mint configuration.");
  return {address,maxSupply,totalSupply,price,limit,open,seed:seed as Hex,minted,owner,treasury};
}
