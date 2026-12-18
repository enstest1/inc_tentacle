import { createPublicKey, verify } from "node:crypto";
export function verifyDiscord(raw: string, signature: string, timestamp: string, publicKey: string, now=Date.now()): boolean {
  if (!/^[0-9a-f]{128}$/i.test(signature) || !/^[0-9a-f]{64}$/i.test(publicKey) || !/^\d{10}$/.test(timestamp)) return false;
  if (Math.abs(now/1000-Number(timestamp))>300) return false;
  try {
    const key=createPublicKey({key:Buffer.concat([Buffer.from("302a300506032b6570032100","hex"),Buffer.from(publicKey,"hex")]),format:"der",type:"spki"});
    return verify(null,Buffer.from(timestamp+raw),key,Buffer.from(signature,"hex"));
  } catch {return false;}
}
