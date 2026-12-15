// 정답 해시와 잠긴 장(2장~)의 암호문을 만든다. 원본(content/)은 게임 파일에 들어가지 않는다.
//   node scripts/build-data.mjs  →  src/data/secure.gen.js
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const ROOT = new URL('..', import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, ROOT), 'utf8'));
const out = new URL('src/data/secure.gen.js', ROOT);

if (!existsSync(new URL('content/answers.json', ROOT))) {
  if (existsSync(out)) { console.log('[data] content/ 없음: 이미 만들어 둔 secure.gen.js를 그대로 씁니다.'); process.exit(0); }
  console.error('[data] content/answers.json이 없습니다.'); process.exit(1);
}

const answers = read('content/answers.json');
const enc = new TextEncoder();
const b64 = (buf) => Buffer.from(buf).toString('base64');
const hex = (buf) => Buffer.from(buf).toString('hex');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const digest = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));

// 판정용 해시 (게임 쪽 engine/secure.js와 같은 규칙)
// 장 끝 제출은 근거 카드 조합이 여러 개 정답일 수 있다 (alt): full은 그 조합마다 하나씩
const checks = {};
const paths = (a) => [a.cards, ...(a.alt || [])].map((cards) => `${a.concl}|${cards.split(',').map((x) => x.trim()).sort().join(',')}`);
for (const [id, a] of Object.entries(answers)) {
  if (id.startsWith('_')) continue;
  if (typeof a === 'string') checks[id] = await sha(`mije:${id}:${a}`);
  else checks[id] = { concl: await sha(`mije:${id}:c:${a.concl}`), full: await Promise.all(paths(a).map((k) => sha(`mije:${id}:${k}`))) };
}

// N장 본문은 (N-1)장 결론 제출의 정답으로만 열린다.
// 본문은 본문 전용 열쇠(CEK)로 한 번 암호화하고, 그 열쇠를 정답 경로마다 따로 감싼다(key wrapping).
// 그래서 근거 카드 조합이 두 가지여도 같은 본문이 열린다.
// salt·iv는 본문에서 결정적으로 만든다: 내용이 같으면 생성 파일도 같아서 커밋할 때마다 바뀌지 않고,
// 내용이 바뀌면 iv도 바뀌어 같은 열쇠로 같은 iv를 다시 쓰는 일(AES-GCM에서 위험)이 없다.
const ITER = 120000;
const locked = {};
for (let n = 2; n <= 9; n++) {
  const file = new URL(`content/ch${n}.json`, ROOT);
  if (!existsSync(file)) continue;
  const prev = answers[`s${n - 1}`];
  if (!prev) { console.error(`[data] ch${n}.json을 열 s${n - 1} 정답이 없습니다.`); process.exit(1); }
  const plainText = JSON.stringify(JSON.parse(readFileSync(file, 'utf8')));
  const cekRaw = await digest(`cek:${n}:${plainText}`);
  const cek = await crypto.subtle.importKey('raw', cekRaw, 'AES-GCM', false, ['encrypt']);
  const iv = (await digest(`iv:${n}:${plainText}`)).slice(0, 12);
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cek, enc.encode(plainText));
  const wraps = [];
  for (const pass of paths(prev)) {
    const salt = (await digest(`salt:${n}:${pass}:${plainText}`)).slice(0, 16);
    const wiv = (await digest(`wiv:${n}:${pass}:${plainText}`)).slice(0, 12);
    const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const wrapped = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: wiv }, kek, cekRaw);
    wraps.push({ salt: b64(salt), iv: b64(wiv), data: b64(wrapped) });
  }
  locked[`ch${n}`] = { iter: ITER, iv: b64(iv), data: b64(data), wraps };
}

writeFileSync(out, `// 자동 생성 파일 (scripts/build-data.mjs). 직접 고치지 마세요.
export const CHECKS = ${JSON.stringify(checks, null, 2)};
export const LOCKED = ${JSON.stringify(locked, null, 2)};
`);
console.log(`[data] 정답 해시 ${Object.keys(checks).length}개, 잠긴 장 ${Object.keys(locked).join(', ')}`);
