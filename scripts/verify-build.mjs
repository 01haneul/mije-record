// 빌드 결과에 잠긴 장(2장~)의 원문이나 정답 표가 들어가지 않았는지 검사한다. 들어 있으면 실패.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const chapters = existsSync(join(root, 'content')) ? readdirSync(join(root, 'content')).filter((f) => /^ch\d+\.json$/.test(f)) : [];
if (!chapters.length) { console.log('[verify] content/ 없음: 건너뜀'); process.exit(0); }
const needles = new Set();
const walk = (v) => {
  if (typeof v === 'string') { if (v.length >= 14) needles.add(v.slice(0, 14)); }
  else if (v && typeof v === 'object') Object.values(v).forEach(walk);
};
chapters.forEach((f) => walk(JSON.parse(readFileSync(join(root, 'content', f), 'utf8'))));
// 공개 소스(src/, 자동 생성 파일 제외)에 똑같이 나오는 문장은 유출이 아니다 (1장 대사, 그림 코드 등)
const srcFiles = [];
const listSrc = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? listSrc(p) : /\.(js|css)$/.test(p) && !p.endsWith('secure.gen.js') && srcFiles.push(p); });
listSrc(join(root, 'src'));
const pub = srcFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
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
console.log(`[verify] 통과: 파일 ${files.length}개에서 잠긴 장(${chapters.map((f) => f.slice(2, -5)).join('·')}장) 원문·정답 없음`);
