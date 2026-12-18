import { encodeAbiParameters, keccak256, stringToHex, type Hex } from "viem";
export const PREVIEW_SEED=keccak256(stringToHex("tentacle-abyss-preview-v1"));
const palettes=[["#a798ff","#6024dd","Ultraviolet"],["#6fffe9","#087c8a","Abyssal Teal"],["#ffb7e1","#ad397f","Rose Plasma"],["#ffe29b","#bd5b29","Amber Current"],["#a9d7ff","#2458c8","Glacier"]] as const;
const hashPair=(a:bigint,b:bigint)=>BigInt(keccak256(encodeAbiParameters([{type:"uint256"},{type:"uint256"}],[a,b])));
export function abyssArt(seed:Hex,id:bigint){
  if(id<1n||id>10000n||!/^0x[0-9a-f]{64}$/i.test(seed))throw Error("Invalid preview seed or token ID");
  const h=BigInt(keccak256(encodeAbiParameters([{type:"bytes32"},{type:"uint256"}],[seed,id])));
  const [bright,dark,spectrum]=palettes[Number(h%5n)];
  const count=5n+(h>>16n)%5n;
  const rotation=(h>>8n)%360n;
  const stars=Array.from({length:16},(_,i)=>{const a=hashPair(h,BigInt(i+100));return `<circle cx="${18n+a%364n}" cy="${18n+(a>>16n)%364n}" r="${1n+(a>>40n)%2n}" fill="#b7b2db" opacity=".25"/>`;}).join("");
  const arms=Array.from({length:Number(count)},(_,i)=>{const a=hashPair(h,BigInt(i));const rot=(BigInt(i)*360n/count+rotation)%360n,bend=55n+a%90n,tip=138n+(a>>16n)%52n,width=3n+(a>>32n)%6n;const d=`M 0 0 C 14 -30 -${bend} -60 0 -${tip}`;return `<g transform="rotate(${rot})"><path d="${d}" stroke="url(#ink)" stroke-width="${width}" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#f5f2ff" stroke-opacity=".44" stroke-width="1" fill="none"/><circle cy="-${tip}" r="2.6" fill="url(#ink)"/></g>`;}).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><radialGradient id="bg"><stop stop-color="${dark}" stop-opacity=".23"/><stop offset="1" stop-color="#080911"/></radialGradient><linearGradient id="ink"><stop stop-color="${bright}"/><stop offset="1" stop-color="${dark}" stop-opacity=".5"/></linearGradient></defs><rect width="400" height="400" fill="#080911"/><rect width="400" height="400" fill="url(#bg)"/>${stars}<g fill="none" stroke="#b7b2db" stroke-opacity=".15"><circle cx="200" cy="200" r="182"/><circle cx="200" cy="200" r="148" stroke-dasharray="2 7"/><circle cx="200" cy="200" r="38"/></g><g transform="translate(200 200)">${arms}<circle r="19" fill="#080911" stroke="${bright}" stroke-width="3"/><circle r="8" fill="${bright}"/><circle r="3" fill="#f5f2ff"/></g><text x="18" y="26" font-family="monospace" font-size="9" fill="#b7b2db">TENTACLE // ABYSS</text><text x="18" y="383" font-family="monospace" font-size="9" fill="#b7b2db">SIGNAL ${id}</text></svg>`;
  return {svg,spectrum,tendrils:Number(count),rotation:Number(rotation)};
}
