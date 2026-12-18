import { describe,it,expect } from "vitest";
import { createSchedule,nextOccurrence,scheduleDue,advanceVerified } from "./recurringQueue";
const sender="0x1111111111111111111111111111111111111111";
const plan={name:"Test",purpose:"contributors" as const,chainId:763373 as const,asset:"ETH" as const,csv:"address,amount\n0x2222222222222222222222222222222222222222,0.01",budget:"0.01",dueDate:"2027-01-31",cadence:"monthly" as const};
describe("scheduled queue",()=>{
  it("preserves the monthly anchor after February",()=>{
    const s=createSchedule(plan,sender,"326a6102-1db9-42ea-8a1d-8a502904c453");
    expect(scheduleDue(s,"2027-01-30")).toBe(false);
    expect(scheduleDue(s,"2027-01-31")).toBe(true);
    const feb=advanceVerified(s,[("0x"+"ab".repeat(32)) as `0x${string}`]);
    expect(feb.plan.dueDate).toBe("2027-02-28");
    expect(nextOccurrence(feb)).toBe("2027-03-31");
  });
});
