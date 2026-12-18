import { describe,it,expect } from "vitest";
import { parseTokenIds,rewardCsv } from "./holderRewards";
const A="0x1111111111111111111111111111111111111111" as const;
const B="0x2222222222222222222222222222222222222222" as const;
describe("holder rewards",()=>{
  it("aggregates per NFT rewards by owner exactly",()=>{
    const result=rewardCsv([A,A,B],"0.125",6);
    expect(result.holders).toBe(2);expect(result.total).toBe("0.375");expect(result.csv).toContain(A+",0.25");
  });
  it("rejects duplicated or invalid token IDs",()=>{
    expect(parseTokenIds("0, 1, 2")).toEqual([0n,1n,2n]);
    expect(()=>parseTokenIds("1,01")).toThrow("Duplicate");
    expect(()=>parseTokenIds("-1")).toThrow();
  });
});
