// 엔딩 다섯 개. 제목과 힌트만 공개 코드에 둔다 (엔딩 본문은 최종장 암호문 안에 있다)
export const ENDINGS = [
  { no: 1, title: '증거를 지운 사람', hint: '그를 믿게 된 사람만 볼 수 있는 결말' },
  { no: 2, title: '잘못된 체포', hint: '가장 수상한 사람이 범인일까' },
  { no: 3, title: '미제 기록', hint: '기록에 없는 것까지 모두 찾았을 때' },
  { no: 4, title: '체포', hint: '요청서가 받아들여졌을 때' },
  { no: 5, title: '기각', hint: '세 번 모두 돌려받았을 때' },
];

// 본 엔딩은 세이브와 따로 기기에 남긴다: 처음부터 다시 해도 앨범은 그대로
const KEY = 'mije.endings';
export function seenEndings() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function markEnding(no) {
  const s = new Set(seenEndings());
  s.add(no);
  try { localStorage.setItem(KEY, JSON.stringify([...s].sort())); } catch { /* 저장소를 못 쓰는 환경 */ }
}
