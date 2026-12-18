import assert from 'node:assert/strict';
import { createSampleState } from '../src/data/seed.ts';
import { normalizeHinglish } from '../src/engine/normalizer.ts';
import { parseLocalHinglish } from '../src/engine/localParser.ts';
import { executeTurn } from '../src/engine/dialogManager.ts';

console.log('Running BolKhata engine tests...');

// 1. Normalization
assert.equal(
  normalizeHinglish('Sharma g ne do kilo cheeni aur ek parle jee liya'),
  'sharma ji ne 2 kg chini aur 1 parle-g liya'
);

// 2. Ambiguous surname disambiguation flow
let state = createSampleState();
let actions = parseLocalHinglish('Sharma ji ne 2 kg chini aur ek Parle-G udhaar liya', state.customers, state.catalog);
let turn = executeTurn(state, 'Sharma ji ne 2 kg chini aur ek Parle-G udhaar liya', actions);
assert.equal(turn.nextState.pending?.kind, 'disambiguate_customer', 'Should ask which Sharma ji');
state = turn.nextState;

turn = executeTurn(state, 'Rahul', [{ type: 'unknown', confidence: 0.3 }]);
assert.equal(turn.nextState.pending, null, 'Disambiguation should clear');
const rahul = turn.nextState.customers.find((c) => c.name === 'Rahul Sharma')!;
assert.equal(rahul.balance, 340 + 2 * 46 + 10, 'Rahul balance should increase by ₹102');
state = turn.nextState;

// 3. Payment received
actions = parseLocalHinglish('Raju ne 500 jama kiye', state.customers, state.catalog);
turn = executeTurn(state, 'Raju ne 500 jama kiye', actions);
const raju = turn.nextState.customers.find((c) => c.name === 'Raju Verma')!;
assert.equal(raju.balance, 720 - 500, 'Raju balance should drop to ₹220');
state = turn.nextState;

// 4. Multi-intent: payment + restock
actions = parseLocalHinglish('Amit ka 100 jama karo aur doodh khatam hone wala hai', state.customers, state.catalog);
assert.equal(actions.length, 2, 'Should detect both payment and restock');
turn = executeTurn(state, 'Amit ka 100 jama karo aur doodh khatam hone wala hai', actions);
assert.equal(turn.nextState.customers.find((c) => c.name === 'Amit Sharma')!.balance, 85);
assert.equal(turn.nextState.restock.length, state.restock.length + 1);
state = turn.nextState;

// 5. Undo last transaction (Amit's ₹100 payment)
actions = parseLocalHinglish('galti ho gayi undo karo', state.customers, state.catalog);
turn = executeTurn(state, 'galti ho gayi undo karo', actions);
assert.equal(turn.nextState.customers.find((c) => c.name === 'Amit Sharma')!.balance, 185);

console.log('All BolKhata engine tests passed!');
