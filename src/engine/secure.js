// 정답 판정과 잠긴 장 열기. 게임 파일에는 정답이 없고 해시와 암호문만 있다.
// (브라우저 게임이라 완벽한 보안은 아니다. 목표는 '파일을 열어 봐도 답과 다음 장이 보이지 않게'.)
import { CHECKS, LOCKED } from '../data/secure.gen.js';

const enc = new TextEncoder();
const subtle = globalThis.crypto && globalThis.crypto.subtle;

async function sha(str) {
  const buf = await subtle.digest('SHA-256', enc.encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// 질문 답: 여러 개를 고르는 질문은 번호를 정렬해 쉼표로 잇는다
export const normalize = (picked) => (Array.isArray(picked) ? [...picked].sort((a, b) => a - b).join(',') : String(picked).trim().replace(/^0+(?=\d)/, ''));

export async function checkAnswer(qid, picked) {
  if (!subtle || !CHECKS[qid]) return false;
  return (await sha(`mije:${qid}:${normalize(picked)}`)) === CHECKS[qid];
}

// 장 끝 제출: 1단계 결론, 2단계 결론+카드. 맞으면 다음 장을 여는 열쇠 문자열도 돌려준다.
export async function checkSubmission(sid, concl, cards) {
  const c = CHECKS[sid];
  if (!subtle || !c) return { concl: false, full: false };
  const cardStr = [...cards].sort().join(',');
  const okConcl = (await sha(`mije:${sid}:c:${concl}`)) === c.concl;
  const key = `${concl}|${cardStr}`;
  const okFull = okConcl && (await sha(`mije:${sid}:${key}`)) === c.full;
  return { concl: okConcl, full: okFull, key: okFull ? key : null };
}

const fromB64 = (s) => Uint8Array.from(atob(s), (ch) => ch.charCodeAt(0));
const opened = {};

export async function unlock(name, pass) {
  if (opened[name]) return opened[name];
  const L = LOCKED[name];
  if (!L || !pass || !subtle) return null;
  try {
    const base = await subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    const key = await subtle.deriveKey({ name: 'PBKDF2', salt: fromB64(L.salt), iterations: L.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await subtle.decrypt({ name: 'AES-GCM', iv: fromB64(L.iv) }, key, fromB64(L.data));
    opened[name] = JSON.parse(new TextDecoder().decode(plain));
    return opened[name];
  } catch {
    return null;
  }
}

export const content = (name) => opened[name] || null;
export const secureReady = () => !!subtle;
