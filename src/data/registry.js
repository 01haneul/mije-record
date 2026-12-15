// 질문·제출·대사를 장에 상관없이 찾는 곳. 2장부터는 잠금이 풀린 암호문(chN) 안에 있다.
import { QUESTIONS, SUBMISSION_1, THOUGHTS } from './story.js';
import { content } from '../engine/secure.js';

// 지금 게임에 들어 있는 마지막 장. 이 장을 끝내면 체험판 엔딩이 나온다.
export const LAST_CHAPTER = 6;

// 열린 장들의 본문 (2장부터)
const opened = () => {
  const out = [];
  for (let n = 2; n <= LAST_CHAPTER; n++) { const c = content(`ch${n}`); if (c) out.push(c); }
  return out;
};
export const chContent = (n) => content(`ch${n}`);
export const ch2Content = () => chContent(2);
export const ch3Content = () => chContent(3);
export const ch4Content = () => chContent(4);
export const ch5Content = () => chContent(5);
export const ch6Content = () => chContent(6);

// 열린 장들에서 그림·문서·연결을 찾는다
export function findImage(key) { for (const c of opened()) if (c.images && c.images[key]) return c.images[key]; return null; }
export function findDoc(key) { for (const c of opened()) { const d = (c.articles && c.articles[key]) || (c.docs && c.docs[key]); if (d) return d; } return null; }
export function findLink(key) { for (const c of opened()) if (c.links && c.links[key]) return c.links[key]; return null; }

export function getQuestion(qid) {
  if (QUESTIONS[qid]) return QUESTIONS[qid];
  for (const c of opened()) if (c.questions && c.questions[qid]) return c.questions[qid];
  return null;
}

export function getSubmission(sid) {
  if (sid === 's1') return SUBMISSION_1;
  const c = chContent(Number(sid.slice(1)));
  return c ? c.submission : null;
}

// 2장부터의 대사 한 줄 (id 앞자리가 장 번호)
export const T = (id) => {
  const c = chContent(Number(String(id).split('-')[0]));
  return (c && c.texts && c.texts[id]) || '';
};

// 장마다 등급을 매기는 질문들
export const CHAPTER_QUESTIONS = {
  0: [],
  1: ['q11', 'q12', 'q13', 's1'],
  2: ['q21', 'q22', 'q23', 's2'],
  3: ['q31', 'q32', 'q33', 's3'],
  4: ['q41', 'q42', 'q43', 'q44', 's4'],
  5: ['q51', 'q52', 'q53', 's5'],
  6: [],
};

// 이 줄에서 떠오르는 생각들 (1장은 공개 데이터, 2장부터는 암호문 안)
export function thoughtsFor(spotId) {
  const out = [...(THOUGHTS[spotId] || [])];
  for (const c of opened()) if (c.thoughts && c.thoughts[spotId]) out.push(...c.thoughts[spotId]);
  return out;
}
// 모든 열린 장의 생각 (정리 노트에서 '몇 개 중 몇 개'를 세는 데 쓴다)
export function allThoughts() {
  const all = { ...THOUGHTS };
  for (const c of opened()) for (const [k, v] of Object.entries(c.thoughts || {})) all[k] = [...(all[k] || []), ...v];
  return all;
}
