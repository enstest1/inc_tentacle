/** Operator-controlled local scheduler. No key access, no transaction broadcasting. */
import { readFile, writeFile, rename, mkdir, open, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { resolve, dirname, join } from "node:path";
import { createSchedule, queueSchema, scheduleDue, verifySettlement, advanceVerified } from "../src/lib/recurringQueue";
import { preparePaymentPlan,planSchema } from "../src/lib/paymentPlan";

async function main(){
  const [action,path,arg,...rest]=process.argv.slice(2);
  if(!action||!path)throw Error("Usage: tsx scripts/tentacle-scheduler.ts init state.json plan.json sender | tick state.json | settle state.json txHash…");
  const file=resolve(path);await mkdir(dirname(file),{recursive:true,mode:0o700});
  if(action==="init"){
    if(!arg||rest.length!==1)throw Error("Provide plan JSON and sender address.");
    const plan=planSchema.parse(JSON.parse(await readFile(arg,"utf8")));
    const schedule=createSchedule(plan,rest[0],randomUUID());
    await writeFile(file,JSON.stringify(schedule,null,2),{mode:0o600,flag:"wx"});console.log("Created schedule "+schedule.id);return;
  }
  const lock=file+".lock";const handle=await open(lock,"wx",0o600);
  try{
    const schedule=queueSchema.parse(JSON.parse(await readFile(file,"utf8")));
    if(action==="tick"){
      if(!scheduleDue(schedule,new Date().toISOString().slice(0,10))){console.log("No occurrence due.");return;}
      const output=join(dirname(file),schedule.id+"-"+schedule.plan.dueDate+".unsigned.json");
      try{await writeFile(output,JSON.stringify({scheduleId:schedule.id,sender:schedule.sender,...preparePaymentPlan(schedule.plan)},null,2),{flag:"wx",mode:0o600});console.log("Due unsigned payout: "+output);}
      catch(e){if((e as NodeJS.ErrnoException).code!=="EEXIST")throw e;console.log("Occurrence already prepared; awaiting explicit verified settlement.");}
    }else if(action==="settle"){
      const verified=await verifySettlement(schedule,[arg,...rest].filter(Boolean));
      const next=advanceVerified(schedule,verified);
      const temp=file+"."+randomUUID()+".tmp";
      await writeFile(temp,JSON.stringify(next,null,2),{flag:"wx",mode:0o600});
      await rename(temp,file);console.log(next.finished?"Schedule settled and completed.":"Verified; next occurrence "+next.plan.dueDate);
    }else throw Error("Unknown action.");
  }finally{await handle.close();await unlink(lock);}
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;});
