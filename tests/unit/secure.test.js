// 정답 판정 테스트. 이 파일에는 정답이 없다:
// "보기 중 정답이 정확히 하나만 통과하는지"처럼 성질만 확인한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, checkAnswer, checkSubmission, unlock } from '../../src/engine/secure.js';
import { QUESTIONS, SUBMISSION_1 } from '../../src/data/story.js';

// n개 중 k개를 고르는 모든 조합
function combos(n, k, start = 0, acc = []) {
  if (acc.length === k) return [acc];
  const out = [];
  for (let i = start; i < n; i++) out.push(...combos(n, k, i + 1, [...acc, i]));
  return out;
}

test('normalize: 여러 개 고르기는 순서와 상관없이 같은 문자열이 된다', () => {
  assert.equal(normalize([2, 0, 1]), '0,1,2');
  assert.equal(normalize([1, 0]), normalize([0, 1]));
});

test('normalize: 숫자 입력의 앞자리 0과 공백을 지운다', () => {
  assert.equal(normalize(' 014 '), '14');
  assert.equal(normalize('0'), '0');
});

test('없는 질문 id는 언제나 오답', async () => {
  assert.equal(await checkAnswer('nope', 0), false);
});

for (const [qid, q] of Object.entries(QUESTIONS)) {
  test(`${qid}: 가능한 답 중 정답은 정확히 하나`, async () => {
    const candidates = q.multi ? combos(q.options.length, q.multi) : q.options.map((_, i) => i);
    const passed = [];
    for (const c of candidates) if (await checkAnswer(qid, c)) passed.push(c);
    assert.equal(passed.length, 1);
  });
}

test('1장 결론: 결론 보기 중 정확히 하나만 1단계를 통과한다', async () => {
  let n = 0;
  for (let i = 0; i < SUBMISSION_1.options.length; i++) if ((await checkSubmission('s1', i, [])).concl) n++;
  assert.equal(n, 1);
});

test('1장 결론: 근거 카드가 틀리면 전체 통과도, 2장 열쇠도 없다', async () => {
  for (let i = 0; i < SUBMISSION_1.options.length; i++) {
    const r = await checkSubmission('s1', i, ['P-011', 'P-019']);
    assert.equal(r.full, false);
    assert.equal(r.key, null);
  }
});

test('2장은 틀린 열쇠로 열리지 않는다', async () => {
  assert.equal(await unlock('ch2', 'wrong|key'), null);
  assert.equal(await unlock('ch2', ''), null);
});

test('잠금 화면 비밀번호: 1만 개 중 정확히 하나만 맞다', async () => {
  let n = 0;
  for (let i = 0; i < 10000; i++) if (await checkAnswer('pin', String(i).padStart(4, '0'))) n++;
  assert.equal(n, 1);
});
