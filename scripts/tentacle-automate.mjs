// Offline due-date check and unsigned plan generation through a configured Tentacle API.
import { readFile, writeFile } from "node:fs/promises";
const [file,output]=process.argv.slice(2);
if(!file||!output) throw Error("Usage: node scripts/tentacle-automate.mjs plan.json new-output.json");
const plan=JSON.parse(await readFile(file,"utf8"));
const date=new Date().toISOString().slice(0,10);
if(!/^\d{4}-\d{2}-\d{2}$/.test(plan.dueDate??"")) throw Error("Invalid due date");
if(plan.dueDate>date){console.log("Not due until "+plan.dueDate+" UTC.");process.exit(0);}
const origin=process.env.TENTACLE_PUBLIC_URL;
if(!origin||!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(origin)) throw Error("Set TENTACLE_PUBLIC_URL to a trusted HTTPS Tentacle server. Recipient data will be sent to that server.");
const res=await fetch(origin+"/api/agent/plan",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(plan)});
const body=await res.json();
if(!res.ok) throw Error(body.error??"Plan failed");
await writeFile(output,JSON.stringify(body,null,2),{flag:"wx",mode:0o600});
console.log("Prepared "+body.batches.length+" unsigned batches. No funds moved. Review each batch before signing.");
