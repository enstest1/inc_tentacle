import { NextResponse } from "next/server";
import { boundedText, RequestTooLarge } from "@/lib/boundedJson";
import { verifyDiscord } from "@/lib/discordSignature";
export const runtime="nodejs";
function ephemeral(content:string){return NextResponse.json({type:4,data:{content,flags:64,allowed_mentions:{parse:[]}}});}
export async function POST(request: Request){
  const key=process.env.DISCORD_PUBLIC_KEY;
  if(!key) return NextResponse.json({error:"Discord is not configured"},{status:503});
  let raw:string;
  try {raw=await boundedText(request,65536);} catch(error){return NextResponse.json({error:error instanceof RequestTooLarge?"Request too large":"Invalid body"},{status:error instanceof RequestTooLarge?413:400});}
  if(!verifyDiscord(raw,request.headers.get("x-signature-ed25519")??"",request.headers.get("x-signature-timestamp")??"",key)) return NextResponse.json({error:"Invalid signature"},{status:401});
  try {
    const body=JSON.parse(raw);
    if(body.type===1) return NextResponse.json({type:1});
    if(body.type!==2 || !["tentacle","payout"].includes(body.data?.name)) return ephemeral("Unsupported command.");
    const guild=process.env.DISCORD_GUILD_ID;
    if(!guild || body.guild_id!==guild) return ephemeral("Tentacle is not configured for this server.");
    const channel=process.env.DISCORD_CHANNEL_ID;
    if(!channel || body.channel_id!==channel) return ephemeral("Tentacle is not configured for this channel.");
    const perms=BigInt(body.member?.permissions??"0");
    if((perms&40n)===0n) return ephemeral("Only server administrators or managers may prepare payouts.");
    const origin=process.env.TENTACLE_PUBLIC_URL;
    if(!origin || !/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin)) return ephemeral("Tentacle's public URL is not configured.");
    return ephemeral("Prepare a legitimate community payout: "+origin+"/automate\nReview scheduled payouts: "+origin+"/queue\nSet a budget, import the recipient CSV and review unsigned batches. This command never moves funds or collects private keys.");
  } catch {return NextResponse.json({error:"Invalid interaction"},{status:400});}
}
