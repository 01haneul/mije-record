// 정답 해시와 2장 암호문을 만든다. 원본(content/)은 게임 파일에 들어가지 않는다.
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
const ch2 = read('content/ch2.json');
const enc = new TextEncoder();
const b64 = (buf) => Buffer.from(buf).toString('base64');
const hex = (buf) => Buffer.from(buf).toString('hex');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));

// 판정용 해시 (게임 쪽 engine/secure.js와 같은 규칙)
const checks = {};
for (const [id, a] of Object.entries(answers)) {
  if (id.startsWith('_')) continue;
  if (typeof a === 'string') checks[id] = await sha(`mije:${id}:${a}`);
  else checks[id] = { concl: await sha(`mije:${id}:c:${a.concl}`), full: await sha(`mije:${id}:${a.concl}|${a.cards}`) };
}

// 2장 본문: 1장 결론 제출의 정답 문자열로만 열리는 열쇠
const s1 = answers.s1;
const pass = `${s1.concl}|${s1.cards}`;
// salt·iv는 본문에서 결정적으로 만든다: 내용이 같으면 생성 파일도 같아서 커밋할 때마다 바뀌지 않고,
// 내용이 바뀌면 iv도 바뀌어 같은 열쇠로 같은 iv를 다시 쓰는 일(AES-GCM에서 위험)이 없다.
const plainText = JSON.stringify(ch2);
const digest = async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const salt = (await digest(`salt:${plainText}`)).slice(0, 16);
const iv = (await digest(`iv:${pass}:${plainText}`)).slice(0, 12);
const ITER = 120000;
const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plainText));

writeFileSync(out, `// 자동 생성 파일 (scripts/build-data.mjs). 직접 고치지 마세요.
export const CHECKS = ${JSON.stringify(checks, null, 2)};
export const LOCKED = { ch2: { iter: ${ITER}, salt: '${b64(salt)}', iv: '${b64(iv)}', data: '${b64(ct)}' } };
`);
console.log(`[data] 정답 해시 ${Object.keys(checks).length}개, 2장 암호문 ${Math.round(ct.byteLength / 1024)}KB`);
