// 정답은 저장소에 없다. CI에서는 GitHub Secret(MIJE_ANSWERS), 로컬에서는 content/answers.json에서 읽는다.
import { readFileSync, existsSync } from 'node:fs';

export function loadAnswers() {
  if (process.env.MIJE_ANSWERS) return JSON.parse(process.env.MIJE_ANSWERS);
  const file = new URL('../../content/answers.json', import.meta.url);
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  return null;
}
