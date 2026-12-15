// 프롤로그부터 체험판 끝까지 실제로 눌러 가며 플레이한다.
// 정답이 없는 환경(포크 등)에서는 건너뛴다.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { loadAnswers } from './answers.js';
import { writeFileSync } from 'node:fs';

const ANS = loadAnswers();
const URL = process.env.E2E_URL || `${pathToFileURL(resolve('dist-single/index.html')).href}?fast`;
// SHOTS=1 이면 README용 스크린샷을 docs/screenshots/에 남긴다
const shot = async (page, name) => { if (process.env.SHOTS) await page.screenshot({ path: `docs/screenshots/${name}.png` }); };
const ids = (s) => s.split(',').map((x) => x.trim());

test.skip(!ANS, '정답 파일(content/answers.json 또는 MIJE_ANSWERS)이 없어 건너뜀');

test('프롤로그부터 마지막 장까지 플레이, 다시 열면 이어하기', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  const st = (path) => page.evaluate((p) => p.split('.').reduce((o, k) => o?.[k], window.__mije.state), path);
  const home = async () => { await page.locator('.home-indicator').click(); await page.waitForTimeout(150); };
  const save = async (cardId) => { await page.locator(`[data-card-id="${cardId}"]`).first().click({ button: 'right' }); await page.waitForTimeout(150); };
  // 지금 화면에 있는 줄만 카드로 저장 (정답 카드가 어느 앱에 있는지 테스트가 몰라도 되게)
  async function saveIfHere(cards) {
    for (const c of cards) if (!(await st(`cards.${c}`)) && await page.locator(`[data-card-id="${c}"]`).count()) await save(c);
  }
  // 독백·선택지를 끝까지 넘긴다. choices는 차례로 고를 보기 번호
  async function drain(choices = [], idleMs = 2500) {
    const queue = [...choices];
    let quiet = 0;
    for (let i = 0; i < 300 && quiet < idleMs; i++) {
      await page.waitForTimeout(150);
      if (await page.locator('.overlay.on .chapter-end, .overlay.on .demo-end').count()) return;
      const choice = page.locator('.overlay.on .choice-btn');
      // 5장 제한 시간 선택은 따로 지정이 없으면 '지우지 않아'
      const timed = await page.locator('.overlay.on.timer-mode').count();
      if (await choice.count()) { await choice.nth(timed ? 1 : (queue.length ? queue.shift() : 0)).click(); quiet = 0; continue; }
      const next = page.locator('.overlay.on .narr-btn');
      if (await next.count()) { await next.click(); quiet = 0; continue; }
      quiet += 150;
    }
  }
  // 정리 노트를 열어 열린 물음에 정답을 적는다
  async function solveOpenQuestions() {
    await home();
    await page.locator('.icon', { hasText: '메모' }).click();
    await page.locator('.row-item', { hasText: '정리 노트' }).click();
    await drain([], 600);
    await shot(page, `06-note-${await st('chapter')}`);
    for (let i = 0; i < 4; i++) {
      const sec = page.locator('.note-q:not(.sub)').first();
      if (!(await sec.count())) break;
      const qid = await sec.getAttribute('data-qid');
      await sec.locator('.nb-main').click();
      const a = ANS[qid];
      if (qid === 'q22') await page.fill('.num-in', a);
      else for (const n of ids(a)) await page.locator('.modal-layer.on .q-opt').nth(Number(n)).click();
      await page.locator('.modal-layer.on').getByRole('button', { name: '답하기' }).click();
      await drain([], 800);
      expect(await st(`questions.${qid}.state`)).toBe('solved');
    }
  }
  async function submit(sid) {
    await home();
    await page.locator('.icon', { hasText: '추리 보드' }).click();
    await page.getByText(`${sid.slice(1)}장 결론 제출하기`).click();
    await page.locator('.modal-layer.on .q-opt').nth(Number(ANS[sid].concl)).click();
    for (const c of ids(ANS[sid].cards)) await page.locator(`.sub-card[data-card-id="${c}"]`).click();
    await page.locator('.modal-layer.on .primary', { hasText: '제출' }).click();
    await page.waitForTimeout(400);
    expect(await st(`submissions.${sid}.passed`)).toBe(true);
  }

  // ── 프롤로그 ──
  await page.goto(URL);
  await shot(page, '01-title');
  await page.getByText('시작').click();
  await drain();
  await shot(page, '02-lock');
  await page.locator('.lock-open').click();
  for (const k of '1111') await page.locator(`.key[aria-label="${k}"]`).click();
  await expect(page.locator('.pin-msg')).toContainText('틀렸');
  for (const k of ANS.pin.padStart(4, '0')) await page.locator(`.key[aria-label="${k}"]`).click();
  await expect.poll(() => st('flags.unlocked')).toBe(true);
  await page.locator('header .back').first().click();
  await page.waitForTimeout(1500);
  await home();
  await page.locator('.icon', { hasText: '문자' }).click();
  await page.locator('.row-item', { hasText: '누나' }).click();
  await drain();
  expect(await st('apps.board')).toBe(true);
  await save('P-019');
  await home();
  await page.locator('.icon', { hasText: '메모' }).click();
  await page.locator('.row-item', { hasText: '이걸 보고' }).click();
  await save('P-011');
  await drain();
  // 첫 연결: 보드가 이을 두 카드를 알려 준다
  await home();
  await page.locator('.icon', { hasText: '추리 보드' }).click();
  await expect(page.locator('.board-guide')).toBeVisible();
  await expect(page.locator('.card.hint')).toHaveCount(2);
  await page.locator('.card.hint').nth(0).click();
  await page.locator('.card.hint').nth(1).click();
  await shot(page, '04-board');
  await page.locator('.link-bar button').click();
  await drain([0, 0, 1]);
  await expect(page.locator('.chapter-end')).toBeVisible();

  // ── 1장 ──
  await page.getByText('1장으로').click();
  await drain([1]);
  await page.locator('.icon', { hasText: '메신저' }).click();
  await shot(page, '03-messenger');
  for (const chat of ['채널팀', '제보자 K', '이준호', '정민석']) {
    await page.locator('.row-item', { hasText: chat }).click();
    await page.evaluate(() => { const t = document.querySelector('.thread'); t.scrollTop = t.scrollHeight; t.dispatchEvent(new Event('scroll')); });
    await page.waitForTimeout(300);
    await saveIfHere(ids(ANS.s1.cards));
    await page.locator('header .back').first().click();
  }
  await home();
  await page.locator('.icon', { hasText: '메모' }).click();
  await page.locator('.row-item', { hasText: '같은 사람?' }).click();
  await saveIfHere(ids(ANS.s1.cards));
  await drain();
  expect(Object.keys(await st('questions')).sort()).toEqual(['q11', 'q12', 'q13']);

  // 폰 속 단서: 물음을 품고 단톡을 다시 보면 밑줄 친 줄이 있고, 누르면 생각이 떠오른다
  await home();
  await page.locator('.icon', { hasText: '메신저' }).click();
  await page.locator('.row-item', { hasText: '채널팀' }).click();
  const clue = page.locator('.savable.clue').first();
  await expect(clue).toBeVisible();
  await clue.click();
  await expect(page.locator('.think-pop.on')).toBeVisible();
  await page.waitForTimeout(400);
  await shot(page, '05-thought');
  expect((await st('thoughts.q11'))?.length).toBe(1);

  await solveOpenQuestions();
  await submit('s1');
  await drain([1]);
  await expect(page.locator('.chapter-end')).toBeVisible();

  // ── 2장 (1장 결론으로만 열리는 암호문) ──
  await page.locator('.chapter-end .primary').click();
  await drain();
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => document.querySelector('.doc')?.scrollBy(0, 260));
    await page.waitForTimeout(120);
  }
  await drain([], 1200);
  const read = await st('docRead');
  expect(Object.values(read).filter(Boolean).length).toBe(6);
  await solveOpenQuestions();

  await home();
  await page.locator('.icon', { hasText: '파일' }).click();
  await page.locator('.file-item', { hasText: '2004' }).click();
  await page.locator('.file-row').first().click();
  await page.waitForTimeout(300);
  await shot(page, '08-case-doc');
  await save('C24');
  await drain([], 1000);

  // 사진 14번을 끝까지 확대하면 자국이 보인다
  await home();
  await page.locator('.icon', { hasText: '사진' }).click();
  await page.locator('.album', { hasText: '2004_산장' }).click();
  await page.locator('.ph-cell[aria-label="14 배기관 끝"]').click();
  const box = await page.locator('.pv-stage').boundingBox();
  await page.mouse.click(box.x + box.width * 0.53, box.y + box.height * 0.5);
  await page.waitForTimeout(300);
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await expect.poll(() => st('flags.mark14')).toBe(true);
  await page.waitForTimeout(500);
  await shot(page, '07-photo-zoom');
  await drain([], 800);
  await page.locator('.pv-bar').getByText('카드로 저장').click();
  await page.locator('.viewer-x').click();
  await drain([], 1000);
  await page.locator('.ph-cell[aria-label="17 별채 내부"]').click();
  await drain([0, 0], 2500);
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await drain([], 1500);
  await solveOpenQuestions();
  await drain([], 1500);

  await submit('s2');
  await drain([0]);
  await expect(page.locator('.chapter-end')).toBeVisible();
  await page.locator('.chapter-end .primary').click();

  // ── 3장 (2장 결론으로만 열리는 암호문) ──
  await drain([0]);
  await expect.poll(() => st('flags.ch3Files')).toBe(true);
  await home();
  await page.locator('.icon', { hasText: '파일' }).click();
  await page.locator('.file-item', { hasText: '2011' }).click();
  for (const name of ['2011.10.12', '2011.11.02']) {
    await page.locator('.file-row', { hasText: name }).click();
    await page.waitForTimeout(250);
    await page.locator('header .back').first().click();
  }
  await page.locator('.file-row', { hasText: '엽서_앞면' }).click();
  await page.locator('.viewer-x').click();
  await drain([], 1500);
  await solveOpenQuestions();
  await drain([], 1200);
  expect(await st('apps.map')).toBe(true);

  // 지도: 틀린 좌표 한 번, 그다음 정답
  await home();
  await page.locator('.icon', { hasText: '지도' }).click();
  await page.fill('.map-in >> nth=0', '371.842');
  await page.fill('.map-in >> nth=1', '1285.199');
  await page.getByRole('button', { name: '좌표로 찾기' }).click();
  await expect(page.locator('.map-result')).toContainText('숫자');
  const [lat, lng] = ANS.map3.split(',');
  await page.fill('.map-in >> nth=0', lat);
  await page.fill('.map-in >> nth=1', lng);
  await page.getByRole('button', { name: '좌표로 찾기' }).click();
  await expect.poll(() => st('flags.map3')).toBe(true);
  await shot(page, '10-map');
  await drain([], 2500);
  expect(await st('flags.ch3Scrap')).toBe(true);

  // 엽서를 다시 저장하면 해독된 카드가 된다
  await home();
  await page.locator('.icon', { hasText: '파일' }).click();
  await page.locator('.file-item', { hasText: '2011' }).click();
  await page.locator('.file-row', { hasText: '엽서_앞면' }).click();
  await page.locator('.pv-bar').getByText('카드로 저장').click();
  await page.locator('.viewer-x').click();
  await page.locator('.file-row', { hasText: '1998 스크랩' }).click();
  await saveIfHere(ids(ANS.s3.cards));
  await drain([], 2500);
  await solveOpenQuestions();
  await drain([], 1500);
  expect(await st('flags.sunheeOpen')).toBe(true);

  // 박선희 님 대화방: 끝까지 읽고 통장 사진을 본다
  await home();
  await page.locator('.icon', { hasText: '메신저' }).click();
  await page.locator('.row-item', { hasText: '박선희' }).click();
  await page.evaluate(() => { const t = document.querySelector('.thread'); t.scrollTop = t.scrollHeight; t.dispatchEvent(new Event('scroll')); });
  await saveIfHere(ids(ANS.s3.cards));
  await page.locator('.photo-thumb').first().click();
  await shot(page, '11-bankbook');
  await drain([0], 2500);
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await drain([], 1500);
  expect(await st('flags.c3Told')).toBe(true);
  await solveOpenQuestions();
  await drain([0], 3000);
  expect(await st('flags.c3MinseokDone')).toBe(true);

  await submit('s3');
  await drain([0]);
  await expect(page.locator('.chapter-end')).toBeVisible();
  await page.locator('.chapter-end .primary').click();

  // ── 4장 (3장 결론으로만 열리는 암호문) ──
  if (process.env.SNAP) writeFileSync(process.env.SNAP, await page.evaluate(() => JSON.stringify(localStorage)));
  const openApp = async (name) => { await home(); await page.locator('.icon', { hasText: name }).click(); await page.waitForTimeout(150); };
  const view = async (sel, save = false) => {
    await page.locator(sel).first().click();
    await page.waitForTimeout(300);
    await drain([], 600);
    if (save) await page.locator('.pv-bar').getByText('카드로 저장').click({ timeout: 5000 });
    await drain([], 600);
    if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
    await page.waitForTimeout(200);
  };
  await drain([0]);
  await expect.poll(() => st('flags.ch4Files')).toBe(true);
  await openApp('파일');
  await page.locator('.file-item', { hasText: '2018' }).click();
  for (const name of ['실종전단', '기사_2018', '메모_지환']) {
    await page.locator('.file-row', { hasText: name }).click();
    await page.waitForTimeout(250);
    await drain([], 600);
    await page.locator('header .back').first().click();
  }
  await drain([], 1500);
  await openApp('사진');
  await page.locator('.album', { hasText: '2018_구지환' }).click();
  await view('.ph-cell >> nth=0');
  await view('.ph-cell >> nth=1');
  await drain([], 1500);
  await solveOpenQuestions();
  await drain([], 1500);
  expect(await st('flags.albumNews')).toBe(true);

  await openApp('사진');
  await page.locator('.album', { hasText: '취재 기록' }).click();
  await page.locator('.ph-cell').first().click();
  await drain([], 800);
  await page.getByText('ⓘ 사진 정보').click();
  await drain([], 1200);
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await drain([], 1500);
  await solveOpenQuestions();
  await drain([1], 3000);
  expect(await st('flags.minseok4')).toBe(true);
  // 1장 K가 보낸 스크랩 사진(시계)을 카드로
  await openApp('메신저');
  await page.locator('.row-item', { hasText: '제보자 K' }).click();
  await saveIfHere(ids(ANS.s4.cards));
  await drain([], 1500);

  // 녹음: (1) → (2) → (끝)
  for (const title of ['(1)', '(2)', '(끝)']) {
    await openApp('녹음');
    await page.locator('.rec-row', { hasText: title }).click();
    await page.getByRole('button', { name: /재생/ }).click();
    await expect.poll(() => page.locator('.rec-play').innerText(), { timeout: 20000 }).toContain('다시 듣기');
    await drain([], 800);
    await saveIfHere(ids(ANS.s4.cards));
    await drain([], 1500);
  }
  await shot(page, '12-recording');
  expect(await st('flags.hiddenSeen')).toBe(true);

  // 숨김 앨범: 기기 비밀번호
  await openApp('사진');
  await page.locator('.album-extra .row-item').click();
  await page.fill('.pin-in', ANS.pin.padStart(4, '0'));
  await page.getByRole('button', { name: '확인' }).click();
  await view('.ph-cell >> nth=0', true);
  await view('.ph-cell >> nth=1');
  await drain([], 1500);
  await solveOpenQuestions();
  await drain([], 1500);
  expect(await st('flags.recVisible')).toBe(true);

  // 복구 폴더: 시계 찬 아이의 이름
  await openApp('파일');
  await page.locator('.file-item', { hasText: '복구_1028' }).click();
  await page.fill('.folder-lock .map-in', `윤${ANS.rec4}`);
  await page.getByRole('button', { name: '열기' }).click();
  await view('.file-row:has-text("USB")', true);
  await page.locator('.file-row', { hasText: 'IMG_0013' }).click();
  await page.waitForTimeout(300);
  await drain([1], 2500);
  // 답장하느라 문자 앱으로 넘어갔으니, 복구 폴더로 돌아와 다시 열어 카드로 저장
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await openApp('파일');
  await page.locator('.file-item', { hasText: '복구_1028' }).click();
  await view('.file-row:has-text("IMG_0013")', true);
  await view('.file-row:has-text("IMG_0001")');
  await drain([], 1500);
  expect(await st('flags.H1')).toBe(true);
  await solveOpenQuestions();
  await drain([], 3000);

  await submit('s4');
  await drain([0, 0]);
  await expect(page.locator('.chapter-end')).toBeVisible();
  await page.locator('.chapter-end .primary').click();
  await page.waitForTimeout(500);
  // ── 5장 (4장 결론으로만 열리는 암호문) ──
  if (process.env.SNAP5) writeFileSync(process.env.SNAP5, await page.evaluate(() => JSON.stringify(localStorage)));
  await drain([0], 3000);
  expect(await st('chapter')).toBe(5);
  // 누나의 메시지(사망 추정 시각)를 카드로
  await openApp('메신저');
  await page.locator('.row-item', { hasText: '누나' }).click();
  await saveIfHere(ids(ANS.s5.cards));
  await drain([], 1500);
  // 설정 → 포토릴레이 (그대로 둔다)
  await openApp('설정');
  await page.locator('.set-row', { hasText: '포토릴레이' }).click();
  await drain([1], 3000);
  expect(await st('flags.callLog')).toBe(true);
  // 전화 → 11/6 녹음
  await openApp('전화');
  await page.locator('.row-item', { hasText: '모르는 번호' }).click();
  await page.getByRole('button', { name: /재생/ }).click();
  await page.waitForTimeout(300);
  await page.getByRole('button', { name: /재생/ }).first().click();
  await expect.poll(() => page.locator('.rec-play').innerText(), { timeout: 20000 }).toContain('다시 듣기');
  await drain([], 2500);
  await saveIfHere(ids(ANS.s5.cards));
  await solveOpenQuestions();
  await drain([], 3000);
  // 부산 게시물: 사진 정보를 열고, 답장
  await page.locator('.web-img').click();
  await page.waitForTimeout(300);
  await page.getByText('ⓘ 사진 정보').click();
  await drain([1], 3000);
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await drain([], 1500);
  await solveOpenQuestions();
  await drain([], 2000);
  // 전시 공지 검색 → 길찾기
  await openApp('인터넷');
  await page.fill('.url-in', '○○사진전 공지');
  await page.locator('.url-go').click();
  await drain([], 2000);
  expect(await st('flags.routeOn')).toBe(true);
  await openApp('지도');
  await page.locator('.seg button', { hasText: '길찾기' }).click();
  await page.locator('.map-in').nth(0).fill('○○사진전 전시장');
  await page.locator('.map-in').nth(1).fill('서하계곡 다리');
  await page.getByRole('button', { name: '길찾기' }).last().click();
  await drain([], 2000);
  await solveOpenQuestions();
  // 아홉 시의 거래: "지우지 않아."
  await drain([], 4000);
  await shot(page, '13-deal');
  expect(await st('flags.c5deal')).toBe(true);
  expect(await st('flags.badEnd5')).toBeFalsy();
  await submit('s5');
  await drain([]);
  await expect(page.locator('.chapter-end')).toBeVisible();
  await page.locator('.chapter-end .primary').click();
  await page.waitForTimeout(500);
  // ── 최종장 (5장 결론으로만 열리는 암호문) ──
  if (process.env.SNAP6) writeFileSync(process.env.SNAP6, await page.evaluate(() => JSON.stringify(localStorage)));
  await drain([], 3000);
  expect(await st('chapter')).toBe(6);
  const openRequest = async () => { await openApp('추리 보드'); await page.getByText('재수사 요청서 쓰기').click(); await page.waitForTimeout(300); };
  // 요청서를 처음 열면 상자 이야기 → 상자를 연다
  await openRequest();
  await drain([0], 3000);
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await drain([], 1500);
  expect(await st('flags.pickOn')).toBe(true);
  // 단체사진에서 나 찾기: 한 번 틀리고, 뒷줄 오른쪽 끝
  await openApp('사진');
  await page.locator('.album-extra .row-item', { hasText: '숨김' }).click();
  await page.locator('.ph-cell').first().click();
  await page.waitForTimeout(300);
  await drain([], 600);
  await page.locator('.pick-btn').click();
  await page.locator('.pick-kid').nth(0).click();
  await page.waitForTimeout(400);
  await shot(page, '14-pick');
  await page.locator('.pick-kid').nth(5).click();
  await drain([], 3000);
  expect(await st('flags.H4')).toBe(true);
  // 저장됨: 지워진 줄
  await openApp('사진');
  await page.locator('.album-extra .row-item', { hasText: '저장됨' }).click();
  await drain([], 2500);
  if (await page.locator('.viewer-x').count()) await page.locator('.viewer-x').click();
  await drain([], 1500);
  expect(await st('flags.H2')).toBe(true);
  expect(await page.evaluate(() => ['H1', 'H2', 'H3', 'H4'].filter((k) => window.__mije.state.flags[k]).length)).toBe(4);
  // 재수사 요청서: 범인 + 항목마다 이미 가진 카드로 맞는 조합
  await openRequest();
  await page.locator('.rq-who .q-opt').nth(Number(ANS.rq_motive.concl)).click();
  const have = await page.evaluate(() => Object.keys(window.__mije.state.cards));
  const secIds = ['rq_motive', 'rq_method', 'rq_proof'];
  for (let i = 0; i < 3; i++) {
    const a = ANS[secIds[i]];
    const combo = [a.cards, ...(a.alt || [])].map(ids).find((cs) => cs.every((c) => have.includes(c)));
    expect(combo, `${secIds[i]} 조합`).toBeTruthy();
    const sec = page.locator('.rq-sec').nth(i);
    await sec.locator('summary').click();
    for (const c of combo) await sec.locator(`.sub-card[data-card-id="${c}"]`).click();
  }
  await shot(page, '15-request');
  await page.getByRole('button', { name: '요청서 들고 경찰서로' }).click();
  await drain([0, 0], 4000);
  await expect(page.locator('.demo-end.ending')).toBeVisible();
  await expect(page.locator('.de-stamp')).toHaveText('ENDING 3');
  await page.waitForTimeout(1500);
  await shot(page, '16-ending');
  // 다시 열면 이어하기로 엔딩 화면
  await page.reload();
  await page.getByText('이어하기').click();
  await expect(page.locator('.demo-end.ending')).toBeVisible();


  expect(errors).toEqual([]);
});
