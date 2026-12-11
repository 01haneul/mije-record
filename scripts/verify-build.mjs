// 빌드 결과에 2장 원문이나 정답 표가 들어가지 않았는지 검사한다. 들어 있으면 실패.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
if (!existsSync(join(root, 'content/ch2.json'))) { console.log('[verify] content/ 없음: 건너뜀'); process.exit(0); }
const ch2 = JSON.parse(readFileSync(join(root, 'content/ch2.json'), 'utf8'));
const needles = new Set();
(function walk(v) {
  if (typeof v === 'string') { if (v.length >= 14) needles.add(v.slice(0, 14)); }
  else if (v && typeof v === 'object') Object.values(v).forEach(walk);
})(ch2);
// 1장(공개)에도 똑같이 나오는 문장은 2장 유출이 아니다
const pub = ['src/data/story.js', 'src/data/flow.js'].map((f) => readFileSync(join(root, f), 'utf8')).join('\n');
for (const n of [...needles]) if (pub.includes(n)) needles.delete(n);
['answerCards', 'answers.json', '"concl":"1"'].forEach((s) => needles.add(s));

const dirs = ['dist', 'dist-single', 'dist-app'].map((d) => join(root, d)).filter(existsSync);
const files = [];
const list = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? list(p) : /\.(js|html|css|json)$/.test(p) && files.push(p); });
dirs.forEach(list);
let bad = 0;
for (const f of files) {
  const txt = readFileSync(f, 'utf8');
  for (const n of needles) if (txt.includes(n)) { console.error(`[verify] 평문 발견: ${f.replace(root, '')} → "${n}"`); bad++; }
}
if (bad) { console.error(`[verify] 실패: ${bad}건`); process.exit(1); }
console.log(`[verify] 통과: 파일 ${files.length}개에서 2장 원문·정답 없음`);
