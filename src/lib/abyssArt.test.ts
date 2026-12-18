import { describe,it,expect } from "vitest";
import { abyssArt,PREVIEW_SEED } from "./abyssArt";
describe("ABYSS art",()=>{
  it("is deterministic, varies by token, produces bounded geometry",()=>{
    const a=abyssArt(PREVIEW_SEED,1n),b=abyssArt(PREVIEW_SEED,2n);
    expect(a).toEqual(abyssArt(PREVIEW_SEED,1n));
    expect(a.svg).not.toEqual(b.svg);
    expect(a.tendrils).toBeGreaterThanOrEqual(5);
    expect(a.tendrils).toBeLessThanOrEqual(9);
    expect(a.svg).toContain("SIGNAL 1");
  });
});
