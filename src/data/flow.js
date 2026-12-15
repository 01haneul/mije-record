// 프롤로그 + 1장 진행 규칙. 시나리오 시트의 트리거 칸을 코드로 옮긴 것.
import { FLOOD_SMS } from './story.js';
import { T, ch2Content, ch3Content } from './registry.js';

const has = (s, id) => !!s.cards[id];
const solved = (s, q) => s.questions[q]?.state === 'solved';
export { solved };

export function registerFlow(d) {
  // ───────── 프롤로그 ─────────
  d.register({
    id: 'p_intro',
    when: (s, e) => e.type === 'start' && s.chapter === 0 && !s.flags.phoneOn,
    async run(c) {
      await c.chapterTitle({ kicker: 'PROLOGUE', title: '택배', sub: '죽은 사람의 휴대폰이 도착했다.' });
      await c.narrate('11월 14일 토요일 오후. 모르는 이름으로 택배가 왔다. 보낸 사람, 오태민.', { button: '상자를 연다', scene: 'parcel' });
      await c.narrate('꺼진 휴대폰 한 대, 충전기, 그리고 봉투 하나.', { button: '봉투를 연다', scene: 'parcel' });
      await c.narrate(
        [`${c.state.name} 님께. 저를 모르시겠지만, 저는 당신을 압니다.\n이 폰을 직접 열어 주세요. 비밀번호는 모든 게 시작된 날입니다.`],
        { style: 'note', button: '폰을 충전해 켠다' },
      );
      c.flag('phoneOn');
    },
  });

  d.register({
    id: 'p_unlock',
    when: (s) => s.flags.unlocked,
    async run(c) {
      c.unlock('memo');
      if (!c.state.memos.includes('last')) c.state.memos.push('last');
      c.open('memo', 'last');
    },
  });

  d.register({
    id: 'p_flood',
    when: (s) => s.flags.lastMemoClosed,
    async run(c) {
      c.unlock('sms');
      await c.wait(500);
      for (const m of FLOOD_SMS) {
        c.sms(m.thread, m.text, m.time, m.id, { keepClock: true });
        await c.wait(650);
      }
    },
  });

  d.register({
    id: 'p_dead',
    when: (s) => s.smsRead && s.smsRead.sister,
    async run(c) {
      await c.narrate('이 사람은, 정말로 죽었다.');
      c.unlock('board');
      await c.narrate('진우의 메모 마지막 줄이 떠올랐다. 중요한 건 길게 눌러 카드로 저장해 두라고 했다.\n마지막 메모의 첫 줄과, 누나의 11월 9일 문자를 카드로 저장해 보자.', { button: '알겠다' });
    },
  });

  d.register({
    id: 'p_cards',
    when: (s) => s.fired.p_dead && has(s, 'P-011') && has(s, 'P-019'),
    async run(c) {
      await c.narrate('카드가 두 장 모였다. 추리 보드에서 두 카드를 골라 이어 보자.');
    },
  });

  d.register({
    id: 'p_police',
    when: (s) => s.links.some((l) => l.key === 'P-011|P-019'),
    async run(c) {
      await c.narrate('장난이라면 지나치다. 장난이 아니라면……', { button: '경찰서에 간다' });
      c.clock('11/14 16:40');
      await c.dialogue('경찰서', [
        { who: '이준호 형사', text: '서진우 씨 건이요? 실족으로 종결된 사건입니다.' },
        { who: '이준호 형사', text: '그게 진우 씨 폰이라고요? ……저한테 하려던 얘기가 있었던 것 같은데. 안타깝네요.' },
        { who: '이준호 형사', text: '폰은 유족분과 얘기하세요. 저희가 가져갈 근거는 없습니다.' },
        { who: '이준호 형사', text: '새 증거가 있으면 가져오세요. 그럼 다시 볼 수 있어요.' },
      ], { scene: 'police' });
      await c.narrate('새 증거. 그게 이 폰 안에 있다는 건가.', { button: '집으로' });
      c.clock('11/14 17:20');
    },
  });

  d.register({
    id: 'p_night',
    when: (s) => s.fired.p_police,
    async run(c) {
      await c.wait(1200);
      await c.timeskip('11/14 23:38', 'night');
      c.sms('unknown', '경찰서는 잘 다녀왔어?', '11/14 23:40', 'P-034');
      await c.wait(1500);
      c.sms('unknown', '그 폰 배터리 금방 닳아. 충전기 꽂아 둬.', '11/14 23:41', 'P-035');
      await c.wait(600);
      const pick = await c.choice('답장', ['누구세요?', '진우 씨를 아세요?', '(답하지 않는다)'], { thread: 'unknown' });
      if (pick === 0) {
        c.reply('unknown', '누구세요?', '11/14 23:43');
        c.stat('kyung');
        await c.wait(1500);
        c.sms('unknown', '진우가 얘기 안 해줬나 보네.', '11/14 23:44', 'P-037');
      } else if (pick === 1) {
        c.reply('unknown', '진우 씨를 아세요?', '11/14 23:43');
        c.stat('dong');
        await c.wait(1500);
        c.sms('unknown', '잘 알지. 그 애가 뭘 쫓았는지도.', '11/14 23:44', 'P-038');
      } else {
        c.stat('kyung');
        await c.wait(4000);
        c.sms('unknown', '읽은 거 다 보여.', '11/14 23:47', 'P-039');
      }
    },
  });

  d.register({
    id: 'p_end',
    when: (s) => s.fired.p_night,
    async run(c) {
      await c.wait(1500);
      await c.narrate('그날 밤, 오랜만에 물소리가 나는 꿈을 꿨다.', { scene: 'dream' });
      await c.chapterEnd({ chapter: 0, title: '프롤로그', question: '이 사람은 누구인가?' });
    },
  });

  // ───────── 1장 ─────────
  d.register({
    id: 'c1_start',
    when: (s) => s.chapter === 1,
    async run(c) {
      c.clock('11/15 09:30');
      await c.chapterTitle({ kicker: 'CHAPTER 1', title: '마지막 일주일', sub: '진우는 무엇을 쫓고 있었나.' });
      await c.narrate('일요일 아침. 밤새 문자는 더 오지 않았다.', { button: '폰을 연다', scene: 'morning' });
      await c.narrate('이 폰은 서진우라는 사람의 것이다. 먼저 가족에게 알려야 한다.');
      c.clock('11/15 09:42');
      await c.dialogue('통화 중 · 서지현', [
        { who: c.state.name, text: '저… 서진우 씨 폰을 택배로 받았습니다.' },
        { who: '서지현', text: '…뭐라고요? 그 폰, 아무리 찾아도 없었는데.' },
        { who: '서지현', text: '진우가 당신을 알아요? 처음 듣는 이름인데.' },
      ]);
      const pick = await c.choice('어떻게 답할까?', ['저도 모르는 분이에요', '(마지막 메모 내용을 그대로 말한다)']);
      await c.dialogue('통화 중 · 서지현', [
        pick === 0
          ? { who: '서지현', text: '모르는 사람한테 폰을 보냈다고요? …걔답네요. 이상한 데서 꼭 사람을 믿었어요.' }
          : { who: '서지현', text: '\'다음은 당신\'이요? …그게 무슨 말이에요. 당신은 지금 괜찮아요?' },
        { who: '서지현', text: '걔가 요즘 뭘 쫓았는지 저도 다는 몰라요.' },
        { who: '서지현', text: '경찰은 실족이래요. 근데 걔가 밤에 혼자 계곡 다리를 왜 가요.' },
        { who: '서지현', text: '동생이 당신한테 보낸 거면 이유가 있겠죠. 그 폰, 갖고 계세요.' },
        { who: '서지현', text: '대신 뭘 알게 되면 저한테도 꼭 말해 줘요.' },
      ]);
      for (const id of ['sanjang', 'postcard', 'jihwan', 'same']) {
        if (!c.state.memos.includes(id)) c.state.memos.push(id);
      }
      c.unlock('messenger');
      c.unlock('files');
      await c.narrate('이제 이 폰을 열어 볼 이유가 생겼다. 메신저부터 열어 보자.');
    },
  });

  d.register({
    id: 'c1_smsA',
    quiet: true,
    when: (s) => s.flags.messengerOpened,
    async run(c) {
      await c.wait(900);
      c.sms('unknown', '남의 대화 엿보는 거, 재밌지?', '11/15 10:02', '1-013');
    },
  });

  d.register({
    id: 'c1_smsB',
    quiet: true,
    when: (s) => s.chatsRead.k,
    async run(c) {
      await c.wait(1200);
      c.sms('unknown', 'K라는 사람, 좋은 사람이야. 진우를 많이 도와줬지.', '11/15 10:20', '1-058');
    },
  });

  d.register({
    id: 'c1_smsC',
    quiet: true,
    when: (s) => s.chatsRead.minseok,
    async run(c) {
      await c.wait(1200);
      c.sms('unknown', '민석이 그 애, 화가 많아. 조심해.', '11/15 10:35', '1-083');
    },
  });

  d.register({ id: 'c1_q11', quiet: true, when: (s) => s.chapter === 1 && s.chatsRead.team && s.memosRead.same, run: async (c) => c.openQuestion('q11') });
  d.register({ id: 'c1_q12', quiet: true, when: (s) => s.chapter === 1 && s.chatsRead.minseok, run: async (c) => c.openQuestion('q12') });
  d.register({ id: 'c1_q13', quiet: true, when: (s) => s.chapter === 1 && s.chatsRead.k && s.chatsRead.lee && s.memosRead.same, run: async (c) => c.openQuestion('q13') });

  d.register({
    id: 'c1_ready',
    when: (s) => s.chapter === 1 && solved(s, 'q11') && solved(s, 'q12') && solved(s, 'q13'),
    async run(c) {
      c.state.submissions.s1 = c.state.submissions.s1 || { tries: 0, passed: false };
      await c.narrate('흩어진 질문들이 하나로 모인다. 추리 보드에서 1장의 결론을 제출할 수 있다.');
    },
  });

  d.register({
    id: 'c1_pass',
    when: (s) => s.submissions.s1 && s.submissions.s1.passed,
    async run(c) {
      await c.narrate([
        '진우는 아무에게도 말하지 않았다. 형사도 흘리지 않았다고 했다. 그런데 K는 다음 날 알았다.',
        '경찰 안에, 새는 곳이 있다.',
        'K의 말대로라면, 가장 수상한 사람은 정민석이다.',
      ]);
    },
  });

  d.register({
    id: 'c1_night',
    when: (s) => s.fired.c1_pass,
    async run(c) {
      await c.timeskip('11/15 22:08', 'night');
      c.sms('unknown', '이제 알겠지? 경찰은 안 돼.', '11/15 22:10', '1-111');
      await c.wait(600);
      const pick = await c.choice('답장', ['당신은 누구야?', '경찰 말고 누굴 믿으라는 거야?', '(답하지 않는다)'], { thread: 'unknown' });
      if (pick === 0) {
        c.reply('unknown', '당신은 누구야?', '11/15 22:11');
        c.stat('kyung');
        await c.wait(1300);
        c.sms('unknown', '곧 알게 될 거야. 진우처럼.', '11/15 22:12', '1-113');
      } else if (pick === 1) {
        c.reply('unknown', '경찰 말고 누굴 믿으라는 거야?', '11/15 22:11');
        c.stat('dong');
        await c.wait(1300);
        c.sms('unknown', '아무도. 그게 이 일의 규칙이야.', '11/15 22:12', '1-114');
      } else {
        c.stat('kyung');
        await c.wait(3000);
      }
      await c.wait(1500);
      c.sms('unknown', '민석이부터 만나 봐. 그 애가 제일 많이 알아.', '11/15 22:15', '1-115');
    },
  });

  d.register({
    id: 'c1_end',
    when: (s) => s.fired.c1_night,
    async run(c) {
      await c.wait(1500);
      await c.narrate('민석이 진우에게 준 수사기록. 거기서부터 다시 보자.');
      await c.chapterEnd({ chapter: 1, title: '1장 · 마지막 일주일', question: '2004년 산장의 그날 밤, 무슨 일이 있었나?' });
    },
  });
}


// ─────────────── 2장 · 그 산장의 밤 ───────────────
// 대사는 모두 암호문 안에 있고, 1장 결론을 맞힌 뒤에만 풀린다 (T('2-xxx')).
export function registerChapter2(d) {
  const on2 = (s) => s.chapter === 2 && !!ch2Content();
  const docAll = (s) => ['outline', 'forensic', 'photos', 'witness', 'annex', 'closing'].every((k) => s.docRead[k]);

  d.register({
    id: 'c2_start',
    when: (s) => on2(s),
    async run(c) {
      c.clock('11/16 20:10');
      const title = (ch2Content().title || '').replace(/^2장 · /, '');
      await c.chapterTitle({ kicker: 'CHAPTER 2', title, sub: '2004년 2월, 강원도의 산장.' });
      await c.narrate(T('2-001'), { button: T('2-001b'), scene: 'night' });
      c.unlock('files');
      c.unlock('photos');
      c.flag('ch2Files');
      c.open('files', 'doc');
    },
  });

  // 수사기록을 끝까지 읽으면 그 사람이 말을 건다
  d.register({
    id: 'c2_sms_record',
    quiet: true,
    when: (s) => on2(s) && docAll(s),
    async run(c) {
      await c.wait(1500);
      c.sms('unknown', T('2-012'), '11/16 20:24', '2-012');
    },
  });

  d.register({ id: 'c2_q21', quiet: true, when: (s) => on2(s) && s.docRead.forensic, run: async (c) => c.openQuestion('q21') });

  // 14번 사진을 끝까지 확대해 자국을 찾았을 때
  d.register({
    id: 'c2_mark',
    when: (s) => on2(s) && s.flags.mark14,
    async run(c) {
      await c.narrate(T('2-017'));
    },
  });
  d.register({
    id: 'c2_stare',
    when: (s) => on2(s) && s.flags.stare14,
    async run(c) {
      c.sms('unknown', T('2-018'), '11/16 20:41', '2-018');
    },
  });

  d.register({ id: 'c2_q22', quiet: true, when: (s) => on2(s) && s.flags.albumOpened && (s.flags.handMemoSeen || s.flags.mark14), run: async (c) => c.openQuestion('q22') });

  // 민석의 진술과 맞지 않는 세 가지를 모두 봤을 때
  d.register({
    id: 'c2_minseok',
    when: (s) => on2(s) && s.docRead.witness && s.docRead.annex && s.photosSeen[17],
    async run(c) {
      await c.narrate(T('2-021'));
      c.clock('11/16 21:02');
      const pick = await c.choice(T('2-022q'), [T('2-022o1'), T('2-022o2')]);
      if (pick === 0) {
        c.chat('minseok', { id: '2-022s', time: '11/16 21:03', from: '서진우', text: T('2-022o1') });
        await c.wait(2500);
        c.chat('minseok', { id: '2-023', time: '11/16 21:15', from: '정민석', text: T('2-023') });
        await c.wait(1200);
        c.open('messenger', 'minseok');
        const p2 = await c.choice('답장', [T('2-024o1'), T('2-024o2')]);
        c.chat('minseok', { id: '2-024s', time: '11/16 21:16', from: '서진우', text: p2 === 0 ? T('2-024o1') : T('2-024o2') });
        await c.wait(1800);
        c.chat('minseok', { id: p2 === 0 ? '2-025' : '2-026', time: '11/16 21:18', from: '정민석', text: p2 === 0 ? T('2-025') : T('2-026') });
        await c.wait(1400);
        c.chat('minseok', { id: '2-027', time: '11/16 21:19', from: '정민석', text: T('2-027') });
        await c.wait(2500);
        c.sms('unknown', T('2-028'), '11/16 21:24', '2-028');
      } else {
        await c.narrate(T('2-022a'));
        c.sms('unknown', T('2-022b'), '11/16 21:05', '2-022b');
      }
      c.flag('c2MinseokDone');
    },
  });

  d.register({ id: 'c2_q23', quiet: true, when: (s) => on2(s) && s.flags.c2MinseokDone, run: async (c) => c.openQuestion('q23') });

  // 늦은 밤까지 기록을 보고 있으면 (질문 2를 푼 뒤, 아직 결론 전)
  d.register({
    id: 'c2_late',
    quiet: true,
    when: (s) => on2(s) && solved(s, 'q22') && !(s.submissions.s2 && s.submissions.s2.passed),
    async run(c) {
      c.sms('unknown', T('2-042'), '11/17 01:12', '2-042');
      await c.wait(1200);
      await c.narrate(T('2-043'));
    },
  });

  d.register({
    id: 'c2_ready',
    when: (s) => on2(s) && solved(s, 'q21') && solved(s, 'q22') && solved(s, 'q23'),
    async run(c) {
      c.state.submissions.s2 = c.state.submissions.s2 || { tries: 0, passed: false };
      await c.narrate(T('2-ready'));
    },
  });

  d.register({
    id: 'c2_pass',
    when: (s) => on2(s) && s.submissions.s2 && s.submissions.s2.passed,
    async run(c) {
      await c.narrate([T('2-033'), T('2-034')]);
    },
  });

  d.register({
    id: 'c2_night',
    when: (s) => on2(s) && s.fired.c2_pass,
    async run(c) {
      await c.timeskip('11/16 23:00', 'night');
      c.sms('unknown', T('2-035'), '11/16 23:02', '2-035');
      await c.wait(600);
      const pick = await c.choice('답장', [T('2-036o1'), T('2-036o2'), T('2-036o3')], { thread: 'unknown' });
      if (pick === 0) {
        c.reply('unknown', T('2-036o1'), '11/16 23:03');
        c.stat('dong');
        await c.wait(1300);
        c.sms('unknown', T('2-037'), '11/16 23:04', '2-037');
      } else if (pick === 1) {
        c.reply('unknown', T('2-036o2'), '11/16 23:03');
        c.stat('kyung');
        await c.wait(1300);
        c.sms('unknown', T('2-038'), '11/16 23:04', '2-038');
      } else {
        c.stat('kyung');
        await c.wait(3000);
      }
      await c.wait(1500);
      c.sms('unknown', T('2-039'), '11/16 23:07', '2-039');
    },
  });

  d.register({
    id: 'c2_end',
    when: (s) => on2(s) && s.fired.c2_night,
    async run(c) {
      await c.wait(1500);
      await c.narrate(T('2-041'));
      c.ui.teaser = ch2Content().teaser;
      await c.chapterEnd({ chapter: 2, title: ch2Content().title, question: T('2-endq') });
    },
  });
}


// ─────────────── 3장 · 숫자 엽서 ───────────────
// 2장 결론으로만 열리는 암호문(ch3) 안의 대사를 쓴다.
export function registerChapter3(d) {
  const on3 = (s) => s.chapter === 3 && !!ch3Content();

  d.register({
    id: 'c3_start',
    when: (s) => on3(s),
    async run(c) {
      c.clock('11/18 19:05');
      await c.chapterTitle({ kicker: 'CHAPTER 3', title: '숫자 엽서', sub: '2011년 가을, 저수지. 지갑 속 엽서 한 장.' });
      c.sms('unknown', T('3-001'), '11/18 19:05', '3-001');
      await c.wait(1400);
      await c.narrate(T('3-002'));
      const o = ch3Content().texts['3-003o'];
      const pick = await c.choice(T('3-003'), o, { thread: 'unknown' });
      if (pick === 0) {
        c.reply('unknown', o[0], '11/18 19:06');
        c.stat('dong');
        await c.wait(1300);
        c.sms('unknown', T('3-004'), '11/18 19:07', '3-004');
      } else if (pick === 1) {
        c.reply('unknown', o[1], '11/18 19:06');
        c.stat('kyung');
        await c.wait(1300);
        c.sms('unknown', T('3-005'), '11/18 19:07', '3-005');
      } else {
        c.stat('kyung');
        c.ui.screenOff(c.ui.fast ? 0.1 : 10);
        await c.wait(c.ui.fast ? 200 : 10500);
        c.clock('11/18 19:20');
        await c.narrate(T('3-006'), { scene: 'night' });
      }
      await c.wait(900);
      c.flag('ch3Files');
      await c.narrate(T('3-007'));
      c.open('files', 'f2011');
    },
  });

  // 엽서와 기사를 보고 나면 첫 물음
  d.register({ id: 'c3_q31', quiet: true, when: (s) => on3(s) && s.flags.img_front && (s.flags.art_a2011a || s.flags.art_a2011b), run: async (c) => c.openQuestion('q31') });

  // 위도와 경도라는 걸 알면 지도 앱이 열린다
  d.register({
    id: 'c3_map',
    when: (s) => on3(s) && solved(s, 'q31'),
    async run(c) {
      c.unlock('map');
      await c.narrate(T('3-012ok'));
    },
  });

  // 좌표가 서하계곡을 가리킨 순간
  d.register({
    id: 'c3_pin',
    when: (s) => on3(s) && s.flags.map3,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 2200);
      await c.narrate([T('3-015'), T('3-016'), T('3-017')]);
      c.flag('ch3Scrap');
      await c.narrate(T('3-017f'));
      c.clock('11/18 20:31');
      c.sms('unknown', T('3-018'), '11/18 20:31', '3-018');
    },
  });

  // 1998년 기사를 읽으면 나이가 맞아떨어진다
  d.register({
    id: 'c3_ages',
    when: (s) => on3(s) && s.flags.art_a1998,
    async run(c) {
      await c.wait(1200);
      await c.narrate([T('3-020'), T('3-021')]);
    },
  });
  d.register({ id: 'c3_q32', quiet: true, when: (s) => on3(s) && s.fired.c3_ages, run: async (c) => c.openQuestion('q32') });

  // 두 어른이 이어지면 박선희의 대화방이 열린다
  d.register({
    id: 'c3_sunhee',
    when: (s) => on3(s) && solved(s, 'q32'),
    async run(c) {
      c.flag('sunheeOpen');
      c.state.chatsRead.sunhee = false;
      await c.narrate(T('3-023'));
    },
  });

  // 통장 사진까지 보고 나면, 진우의 죽음을 알린다
  d.register({
    id: 'c3_tell',
    when: (s) => on3(s) && s.flags.sunheeOpen && s.chatsRead.sunhee && s.flags.img_bank,
    async run(c) {
      c.clock('11/18 21:30');
      await c.narrate(T('3-030a'));
      await c.choice(T('3-030aq'), ch3Content().texts['3-030ao']);
      c.chat('sunhee', { id: '3-030b', time: '11/18 21:35', from: '서진우', text: T('3-030b') });
      await c.wait(c.ui.fast ? 100 : 3500);
      c.chat('sunhee', { id: '3-030c', time: '11/18 21:52', from: '박선희', text: T('3-030c') });
      await c.wait(c.ui.fast ? 100 : 2200);
      c.chat('sunhee', { id: '3-030d', time: '11/18 21:55', from: '박선희', text: T('3-030d') });
      c.flag('c3Told');
    },
  });
  d.register({ id: 'c3_q33', quiet: true, when: (s) => on3(s) && s.flags.c3Told, run: async (c) => c.openQuestion('q33') });

  // 송금과 죽음이 나란히 놓이면, 민석이 먼저 연락해 온다
  d.register({
    id: 'c3_minseok',
    when: (s) => on3(s) && solved(s, 'q33'),
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 1800);
      c.clock('11/18 22:15');
      c.chat('minseok', { id: '3-032', time: '11/18 22:15', from: '정민석', text: T('3-032') });
      await c.wait(1300);
      c.chat('minseok', { id: '3-033', time: '11/18 22:15', from: '정민석', text: T('3-033') });
      await c.wait(900);
      c.open('messenger', 'minseok');
      const o = ch3Content().texts['3-034o'];
      const pick = await c.choice(T('3-034'), o);
      c.chat('minseok', { id: '3-034s', time: '11/18 22:16', from: '서진우', text: o[pick] });
      await c.wait(2000);
      c.chat('minseok', { id: pick === 0 ? '3-035' : '3-036', time: '11/18 22:18', from: '정민석', text: T(pick === 0 ? '3-035' : '3-036') });
      await c.wait(1600);
      c.chat('minseok', { id: '3-037', time: '11/18 22:20', from: '정민석', text: T('3-037') });
      await c.wait(2600);
      c.sms('unknown', T('3-038'), '11/18 22:24', '3-038');
      await c.wait(2400);
      // 심리전 보상: 동조한 사람에게는 진짜 정보, 경계한 사람에게는 섬뜩한 복선
      const { dong, kyung } = c.state.stats;
      if (dong >= 2 && dong >= kyung) {
        c.sms('unknown', T('3-039'), '11/18 22:31', '3-039');
        await c.wait(1200);
        await c.narrate(T('3-040'));
      } else if (kyung >= 2) {
        c.sms('unknown', T('3-040a'), '11/18 22:31', '3-040a');
        await c.wait(1200);
        await c.narrate(T('3-040b'));
      }
      c.flag('c3MinseokDone');
    },
  });

  d.register({
    id: 'c3_ready',
    when: (s) => on3(s) && solved(s, 'q31') && solved(s, 'q32') && solved(s, 'q33') && s.flags.c3MinseokDone,
    async run(c) {
      c.state.submissions.s3 = c.state.submissions.s3 || { tries: 0, passed: false };
      await c.narrate(T('3-ready'));
    },
  });

  d.register({
    id: 'c3_pass',
    when: (s) => on3(s) && s.submissions.s3 && s.submissions.s3.passed,
    async run(c) {
      await c.narrate([T('3-043'), T('3-044')]);
    },
  });

  d.register({
    id: 'c3_night',
    when: (s) => on3(s) && s.fired.c3_pass,
    async run(c) {
      await c.timeskip('11/18 23:58', 'night');
      c.sms('unknown', T('3-045'), '11/18 23:58', '3-045');
      await c.wait(c.ui.fast ? 100 : 4000);
      c.sms('unknown', T('3-046'), '11/18 23:59', '3-046');
      await c.wait(1500);
      await c.narrate(T('3-047'));
    },
  });

  d.register({
    id: 'c3_end',
    when: (s) => on3(s) && s.fired.c3_night,
    async run(c) {
      await c.wait(1200);
      c.ui.teaser = ch3Content().teaser;
      await c.chapterEnd({ chapter: 3, title: ch3Content().title, question: T('3-endq') });
    },
  });
}
