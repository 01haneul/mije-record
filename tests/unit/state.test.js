// 저장·진행 코드 테스트: 조작되거나 망가진 코드로 게임이 멈추거나 오염되지 않는지
import test from 'node:test';
import assert from 'node:assert/strict';
import { newState, toCode, fromCode } from '../../src/engine/state.js';

test('진행 코드로 저장했다가 불러오면 같은 상태', () => {
  const s = newState();
  s.chapter = 1;
  s.name = '하늘';
  s.cards['P-011'] = { id: 'P-011', label: '메모', text: '첫 줄' };
  const back = fromCode(toCode(s));
  assert.equal(back.chapter, 1);
  assert.equal(back.name, '하늘');
  assert.deepEqual(back.cards['P-011'], s.cards['P-011']);
});

test('__proto__를 심은 코드는 프로토타입을 오염시키지 못한다', () => {
  const evil = JSON.parse('{"v":1,"__proto__":{"polluted":1},"flags":{"__proto__":{"polluted":1}},"cards":{"constructor":{"prototype":{"polluted":1}}}}');
  const s = fromCode(toCode(evil));
  assert.equal({}.polluted, undefined);
  assert.equal(s.flags.polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(s.cards, 'constructor'), false);
});

test('범위를 벗어난 값은 잘라 낸다', () => {
  const s = fromCode(toCode({ ...newState(), chapter: 99, name: '아주아주아주아주긴이름입니다' }));
  assert.equal(s.chapter, 6);
  assert.ok(s.name.length <= 8);
});

test('모양이 틀린 값은 기본값으로 되돌린다', () => {
  const s = fromCode(toCode({ ...newState(), cards: 'not-an-object', cardOrder: { a: 1 }, chapter: 'x' }));
  assert.deepEqual(s.cards, {});
  assert.deepEqual(s.cardOrder, []);
  assert.equal(s.chapter, 0);
});

test('망가진 코드는 설명이 있는 에러로 거절한다', () => {
  assert.throws(() => fromCode('hello'), /형식/);
  assert.throws(() => fromCode('MJ1.abc.!!!'), /읽을 수 없|손상/);
  const good = toCode(newState());
  const tampered = good.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A'));
  assert.throws(() => fromCode(tampered));
  assert.throws(() => fromCode(`MJ1.x.${'A'.repeat(400001)}`), /너무 길/);
});
