import {assertInitialJsBudget,MAX_ENCODED_BYTES,MAX_INITIAL_BYTES} from '../scripts/initial-js-budget.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
test('PEM-051: a medição do Chromium falha em excesso absoluto ou relativo e em dados inválidos',()=>{
 assert.doesNotThrow(()=>assertInitialJsBudget(MAX_INITIAL_BYTES));
 assert.throws(()=>assertInitialJsBudget(MAX_INITIAL_BYTES+1),/PEM-051/);
 assert.doesNotThrow(()=>assertInitialJsBudget(102_000,100_000));
 assert.throws(()=>assertInitialJsBudget(102_001,100_000),/PEM-051/);
 assert.doesNotThrow(()=>assertInitialJsBudget(251_583,undefined,MAX_ENCODED_BYTES));
 assert.throws(()=>assertInitialJsBudget(MAX_ENCODED_BYTES+1,undefined,MAX_ENCODED_BYTES),/PEM-051/);
 for(const n of [0,-1,NaN,Infinity,0.5])assert.throws(()=>assertInitialJsBudget(n),/inválida/);
});
