// 이야기 진행기 테스트: 규칙이 한 번씩만 돌고, 조용한 규칙은 쉬는 순간에만 온다
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDirector } from '../../src/engine/director.js';
import { newState } from '../../src/engine/state.js';

const fakeUI = () => ({ fast: false, refresh() {}, isCalm: () => true, banner() {}, markNew() {} });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// pump는 비동기로 돌기 때문에, emit 뒤 한 틱 기다린다
const settle = () => sleep(5);

function setup(opts = {}) {
  const state = newState();
  const d = createDirector({ state, ui: fakeUI(), persist() {}, ...opts });
  return { state, d };
}

test('조건이 맞으면 규칙이 한 번만 실행된다', async () => {
  const { d } = setup();
  let n = 0;
  d.register({ id: 'r', when: (s, e) => e.type === 'go', run: async () => { n++; } });
  d.emit('go'); await settle();
  d.emit('go'); await settle();
  assert.equal(n, 1);
  d.stop();
});

test('규칙이 바꾼 상태로 다음 규칙이 이어서 실행된다 (연쇄)', async () => {
  const { state, d } = setup();
  const order = [];
  d.register({ id: 'a', when: (s, e) => e.type === 'go', run: async (c) => { order.push('a'); c.flag('aDone'); } });
  d.register({ id: 'b', when: (s) => !!s.flags.aDone, run: async () => { order.push('b'); } });
  d.emit('go'); await settle();
  assert.deepEqual(order, ['a', 'b']);
  assert.ok(state.fired.a && state.fired.b);
  d.stop();
});

test('조용한 규칙은 읽는 중(change)에는 오지 않고, 홈으로 나왔을 때 온다', async () => {
  const { d } = setup({ breath: 0 });
  let n = 0;
  d.register({ id: 'q', quiet: true, when: () => true, run: async () => { n++; } });
  d.emit('change'); await settle();
  assert.equal(n, 0);
  d.emit('home'); await settle();
  assert.equal(n, 1);
  d.stop();
});

test('사건 직후에는 숨 돌릴 틈(breath) 동안 조용한 규칙을 미룬다', async () => {
  const { d } = setup({ breath: 80 });
  let quiet = 0;
  d.register({ id: 'story', when: (s, e) => e.type === 'go', run: async () => {} });
  d.register({ id: 'q', quiet: true, when: (s) => !!s.fired.story, run: async () => { quiet++; } });
  d.emit('go'); await settle();
  d.emit('home'); await settle();
  assert.equal(quiet, 0, '방금 사건이 있었으니 아직 오면 안 된다');
  await sleep(100);
  d.emit('home'); await settle();
  assert.equal(quiet, 1);
  d.stop();
});

test('조용한 규칙은 한 번에 하나씩만 온다', async () => {
  const { d } = setup({ breath: 0 });
  const got = [];
  d.register({ id: 'q1', quiet: true, when: () => true, run: async () => { got.push(1); } });
  d.register({ id: 'q2', quiet: true, when: () => true, run: async () => { got.push(2); } });
  d.emit('home'); await settle();
  assert.deepEqual(got, [1]);
  d.emit('home'); await settle();
  assert.deepEqual(got, [1, 2]);
  d.stop();
});
