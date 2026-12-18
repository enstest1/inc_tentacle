import { afterEach, describe, expect, it, vi } from "vitest";
import { generateKeyPairSync, sign } from "node:crypto";
import { POST } from "../app/api/discord/interactions/route";

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const publicHex = publicKey.export({ format: "der", type: "spki" }).subarray(-32).toString("hex");
function setup() {
  vi.stubEnv("DISCORD_PUBLIC_KEY", publicHex);
  vi.stubEnv("DISCORD_GUILD_ID", "123456789");
  vi.stubEnv("DISCORD_CHANNEL_ID", "987654321");
  vi.stubEnv("TENTACLE_PUBLIC_URL", "https://tentacle.example");
}
function request(body: unknown) {
  const raw = JSON.stringify(body);
  const timestamp = Math.floor(Date.now()/1000).toString();
  const signature = sign(null, Buffer.from(timestamp+raw), privateKey).toString("hex");
  return new Request("https://tentacle.example/api/discord/interactions", {method:"POST",body:raw,headers:{"x-signature-ed25519":signature,"x-signature-timestamp":timestamp}});
}
const command={type:2,guild_id:"123456789",channel_id:"987654321",data:{name:"payout"},member:{permissions:"32"}};
afterEach(()=>vi.unstubAllEnvs());
describe("Discord interactions",()=>{
  it("accepts signed ping and approved guild/channel manager command",async()=>{
    setup();
    expect(await (await POST(request({type:1}))).json()).toEqual({type:1});
    const result=await (await POST(request(command))).json();
    expect(result.data.flags).toBe(64);
    expect(result.data.content).toContain("https://tentacle.example/queue");
  });
  it("refuses other guilds, channels, and non-managers",async()=>{
    setup();
    for (const [patch,reason] of [[{guild_id:"111"},"server"],[{channel_id:"222"},"channel"],[{member:{permissions:"0"}},"administrators"]] as const){
      const result=await (await POST(request({...command,...patch}))).json();
      expect(result.data.content).toContain(reason);
      expect(result.data.content).not.toContain("/queue");
    }
  });
  it("rejects oversized and unsigned requests",async()=>{
    setup();
    expect((await POST(new Request("https://tentacle.example",{method:"POST",body:"x".repeat(70000)}))).status).toBe(413);
    expect((await POST(new Request("https://tentacle.example",{method:"POST",body:"{}"}))).status).toBe(401);
  });
});
