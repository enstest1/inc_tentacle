import {describe,it,expect} from "vitest";
import {boundedJson,RequestTooLarge} from "./boundedJson";
describe("bounded JSON",()=>{
  it("parses within bounds",async()=>{expect(await boundedJson(new Request("https://example.test",{method:"POST",body:'{"ok":true}'}),32)).toEqual({ok:true});});
  it("rejects oversized bodies before parsing",async()=>{await expect(boundedJson(new Request("https://example.test",{method:"POST",body:"x".repeat(25)}),10)).rejects.toBeInstanceOf(RequestTooLarge);});
});
