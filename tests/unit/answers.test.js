// 실제 정답으로 판정과 잠긴 장 열기를 확인한다. 정답은 저장소에 없으므로
// content/answers.json(내 컴퓨터) 또는 MIJE_ANSWERS(CI Secret)가 있을 때만 돈다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAnswers } from '../e2e/answers.js';
import { checkAnswer, checkSubmission, unlock } from '../../src/engine/secure.js';
import { LOCKED } from '../../src/data/secure.gen.js';

const ANS = loadAnswers();
const skip = !ANS && '정답이 없어 건너뜀';
const ids = (s) => s.split(',').map((x) => x.trim());

test('질문마다 정답이 통과한다', { skip }, async () => {
  for (const [id, a] of Object.entries(ANS)) {
    if (id.startsWith('_') || typeof a !== 'string') continue;
    const picked = /^\d+(,\d+)+$/.test(a) ? ids(a).map(Number) : a;
    assert.equal(await checkAnswer(id, picked), true, id);
  }
});

test('장 끝 제출: 근거 카드 조합마다 통과하고, 그 열쇠로 다음 장이 열린다', { skip }, async () => {
  for (const [id, a] of Object.entries(ANS)) {
    if (!/^s\d+$/.test(id)) continue;
    const next = `ch${Number(id.slice(1)) + 1}`;
    for (const cards of [a.cards, ...(a.alt || [])]) {
      const r = await checkSubmission(id, a.concl, ids(cards));
      assert.equal(r.full, true, `${id} ${cards}`);
      if (LOCKED[next]) assert.ok(await unlock(next, r.key), `${next} with ${cards}`);
    }
  }
});

test('결론이 맞아도 카드가 하나라도 다르면 열쇠가 없다', { skip }, async () => {
  for (const [id, a] of Object.entries(ANS)) {
    if (!/^s\d+$/.test(id)) continue;
    const r = await checkSubmission(id, a.concl, [ids(a.cards)[0], 'X-000']);
    assert.equal(r.concl, true);
    assert.equal(r.key, null);
  }
});

test('최종장 요청서: 항목마다 맞는 조합이 모두 통과하고, 범인이 다르면 떨어진다', { skip }, async () => {
  for (const [id, a] of Object.entries(ANS)) {
    if (!id.startsWith('rq_')) continue;
    for (const cards of [a.cards, ...(a.alt || [])]) assert.equal((await checkSubmission(id, a.concl, ids(cards))).full, true, `${id} ${cards}`);
    assert.equal((await checkSubmission(id, '1', ids(a.cards))).full, false, `${id} 다른 범인`);
  }
});
