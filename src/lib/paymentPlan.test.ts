import { describe, expect, it } from "vitest";
import { nextDueDate, preparePaymentPlan } from "./paymentPlan";
import { prepareBatch } from "./agent";
const address=(n:number)=>"0x"+n.toString(16).padStart(40,"0");
const baseline={name:"Contributors",purpose:"contributors",chainId:763373,asset:"ETH",budget:"0.002",dueDate:"2027-01-31",cadence:"monthly",csv:"address,amount\n"+address(1)+",0.001\n"+address(2)+",0.001"};
describe("payment plans",()=>{
  it("prepares unsigned exact totals and February due date",()=>{
    const result=preparePaymentPlan(baseline);
    expect(result.total).toBe("0.002");expect(result.nextDue).toBe("2027-02-28");
    expect(result.batches).toHaveLength(1);expect(result.batches[0].prepared.transaction.value).toBe("0x71afd498d0000");
  });
  it("rejects overspending, duplicates, invalid dates and precision",()=>{
    expect(()=>preparePaymentPlan({...baseline,budget:"0.001"})).toThrow("budget");
    expect(()=>preparePaymentPlan({...baseline,csv:baseline.csv+"\n"+address(1)+",0.001"})).toThrow("Duplicate");
    expect(()=>nextDueDate("2027-02-31","monthly")).toThrow("Invalid");
    expect(()=>prepareBatch({chainId:57073,asset:"USDC",recipients:[address(1)],amounts:["0.1234567"]})).toThrow("TOO_MANY_DECIMALS");
  });
  it("splits 51 recipients into two separate batches",()=>{
    const result=preparePaymentPlan({...baseline,budget:"51",csv:"address,amount\n"+Array.from({length:51},(_,i)=>address(i+1)+",1").join("\n")});
    expect(result.batches.map(b=>b.prepared.recipients)).toEqual([50,1]);
  });
});
