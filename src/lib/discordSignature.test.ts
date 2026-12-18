import { generateKeyPairSync,sign } from "node:crypto";
import { describe,it,expect } from "vitest";
import { verifyDiscord } from "./discordSignature";
describe("Discord signature",()=>{
  it("accepts a valid signed interaction and rejects tampering and stale signatures",()=>{
    const {publicKey,privateKey}=generateKeyPairSync("ed25519");
    const raw='{"type":1}', timestamp="1800000000", now=1800000000000;
    const hex=publicKey.export({format:"der",type:"spki"}).subarray(-32).toString("hex");
    const signature=sign(null,Buffer.from(timestamp+raw),privateKey).toString("hex");
    expect(verifyDiscord(raw,signature,timestamp,hex,now)).toBe(true);
    expect(verifyDiscord(raw+" ",signature,timestamp,hex,now)).toBe(false);
    expect(verifyDiscord(raw,signature,timestamp,hex,now+301000)).toBe(false);
  });
});
