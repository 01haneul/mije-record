// 질문·제출·대사를 장에 상관없이 찾는 곳. 2장부터는 잠금이 풀린 암호문 안에 있다.
import { QUESTIONS, SUBMISSION_1, THOUGHTS } from './story.js';
import { content } from '../engine/secure.js';

const ch2 = () => content('ch2');

export function getQuestion(qid) {
  if (QUESTIONS[qid]) return QUESTIONS[qid];
  const c = ch2();
  return c ? c.questions[qid] : null;
}

export function getSubmission(sid) {
  if (sid === 's1') return SUBMISSION_1;
  if (sid === 's2') { const c = ch2(); return c ? c.submission : null; }
  return null;
}

// 2장 대사 한 줄
export const T = (id) => {
  const c = ch2();
  return (c && c.texts[id]) || '';
};

export const ch2Content = ch2;

// 장마다 등급을 매기는 질문들
export const CHAPTER_QUESTIONS = { 0: [], 1: ['q11', 'q12', 'q13', 's1'], 2: ['q21', 'q22', 'q23', 's2'] };

// 이 줄에서 떠오르는 생각들 (1장은 공개 데이터, 2장은 암호문 안)
export function thoughtsFor(spotId) {
  const c = ch2();
  return [...(THOUGHTS[spotId] || []), ...((c && c.thoughts && c.thoughts[spotId]) || [])];
}
