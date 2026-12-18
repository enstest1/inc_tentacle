import {test} from "node:test";
import assert from "node:assert/strict";
import {validateBatch,createPrepaidBatchSession} from "./adapter.mjs";
const base={sender:"0x1111111111111111111111111111111111111111",recipients:["0x2222222222222222222222222222222222222222"],amounts:["1.125"],maxFee:"0.1",idempotencyKey:"payout-test-01"};
test("exact USDC reimbursement cap and total",()=>{const out=validateBatch(base);assert.equal(out.total,1125000n);assert.equal(out.ceiling,100000n);});
test("reject duplicate targets, sender, excessive decimal precision and zero fee cap",()=>{
  assert.throws(()=>validateBatch({...base,recipients:[base.sender]}));
  assert.throws(()=>validateBatch({...base,recipients:[base.recipients[0],base.recipients[0]],amounts:["1","1"]}));
  assert.throws(()=>validateBatch({...base,amounts:["1.0000001"]}));
  assert.throws(()=>validateBatch({...base,maxFee:"0"}));
});
test("wrong chain/account versions cannot begin a paid operation",async()=>{await assert.rejects(createPrepaidBatchSession({account:{entryPoint:{version:"0.8"}},publicClient:{getChainId:async()=>57073},...base}),/v0.7/);});
