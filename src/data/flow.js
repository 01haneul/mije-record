// 프롤로그 + 1장 진행 규칙. 시나리오 시트의 트리거 칸을 코드로 옮긴 것.
import { FLOOD_SMS } from './story.js';
import { T, ch2Content, ch3Content, ch4Content, ch5Content, ch6Content } from './registry.js';
import { checkSubmission } from '../engine/secure.js';
import { hiddenCount } from '../ui/request.js';
import { toCode } from '../engine/state.js';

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

// ─────────────── 4장 · 우산 쓴 남자 ───────────────
// 3장 결론으로만 열리는 암호문(ch4) 안의 대사를 쓴다.
export function registerChapter4(d) {
  const on4 = (s) => s.chapter === 4 && !!ch4Content();
  const O = (id) => ch4Content().texts[id];
  // 정체불명의 문자에 답하기: 동조/경계가 쌓인다 (③ 답하지 않기는 몇 분 뒤에 한 통 더 온다)
  async function answerUnknown(c, optsId, replies, time, replyTime) {
    const o = O(optsId);
    const pick = await c.choice('답장', o, { thread: 'unknown' });
    c.stat(replies.stats[pick]);
    if (pick < 2) c.reply('unknown', o[pick], time);
    else await c.wait(c.ui.fast ? 100 : 3000);
    await c.wait(1300);
    c.sms('unknown', T(replies.ids[pick]), replyTime, replies.ids[pick]);
    return pick;
  }

  d.register({
    id: 'c4_start',
    when: (s) => on4(s),
    async run(c) {
      c.clock('11/19 06:50');
      await c.chapterTitle({ kicker: 'CHAPTER 4', title: '우산 쓴 남자', sub: '2018년 여름, 비 오는 밤.' });
      await c.narrate(T('4-001'), { scene: 'morning' });
      await c.timeskip('11/19 08:47', 'morning');
      c.sms('unknown', T('4-002'), '11/19 08:47', '4-002');
      await c.wait(1200);
      await c.narrate(T('4-003'));
      await answerUnknown(c, '4-004o', { stats: ['dong', 'kyung', 'kyung'], ids: ['4-005', '4-006', '4-007'] }, '11/19 08:48', '11/19 08:50');
      await c.wait(900);
      c.flag('ch4Files');
      await c.narrate(T('4-008'));
      c.open('files', 'f2018');
    },
  });

  // 진우의 메모를 읽으면 CCTV 앨범이 열린다
  d.register({ id: 'c4_album', when: (s) => on4(s) && s.flags.art_memo4, run: async (c) => { c.flag('album2018'); c.unlock('photos'); await c.narrate(T('4-012')); } });
  d.register({ id: 'c4_q41', quiet: true, when: (s) => on4(s) && s.flags.img_cctv1 && s.flags.img_cctv2, run: async (c) => c.openQuestion('q41') });
  d.register({ id: 'c4_stare', when: (s) => on4(s) && s.flags.stare_cctv2, run: async (c) => c.sms('unknown', T('4-016'), '11/19 12:41', '4-016') });

  // CCTV로 말할 수 있는 것을 고르면 '취재 기록' 앨범이 열린다
  d.register({ id: 'c4_news', when: (s) => on4(s) && solved(s, 'q41'), run: async (c) => { c.flag('albumNews'); await c.narrate(T('4-017')); } });
  d.register({ id: 'c4_exifTip', quiet: true, when: (s) => on4(s) && s.flags.img_parking && !s.flags.exif_parking, run: async (c) => c.narrate(T('4-019')) });
  d.register({
    id: 'c4_exif',
    when: (s) => on4(s) && s.flags.exif_parking,
    async run(c) {
      c.sms('unknown', T('4-020'), '11/19 12:55', '4-020');
      await c.wait(1500);
      await c.narrate(T('4-021'));
    },
  });
  d.register({ id: 'c4_q42', quiet: true, when: (s) => on4(s) && s.fired.c4_exif, run: async (c) => c.openQuestion('q42') });

  // 민석의 해명
  d.register({
    id: 'c4_minseok',
    when: (s) => on4(s) && solved(s, 'q42'),
    async run(c) {
      const msg = (id, time, text) => c.chat('minseok', { id, time, from: '정민석', text: text || T(id) });
      const W = (ms) => c.wait(c.ui.fast ? 60 : ms);
      await W(2000);
      c.clock('11/19 20:30');
      msg('4-023', '11/19 20:30'); await W(1400);
      msg('4-024', '11/19 20:30'); await W(1800);
      msg('4-025', '11/19 20:31'); await W(2200);
      msg('4-026', '11/19 20:32'); await W(900);
      c.open('messenger', 'minseok');
      const o = O('4-027o');
      const pick = await c.choice(T('4-027'), o);
      c.chat('minseok', { id: '4-027s', time: '11/19 20:33', from: '서진우', text: o[pick] });
      await W(1800);
      if (pick === 1) { msg('4-028', '11/19 20:34'); await W(1600); }
      msg('4-029', '11/19 20:35'); await W(2000);
      msg('4-030', '11/19 20:36'); await W(2000);
      msg('4-031', '11/19 20:37'); await W(1200);
      msg('4-032', '11/19 20:37'); await W(2200);
      c.chat('minseok', { id: '4-033', time: '11/19 20:40', from: '정민석', text: T('4-033'), img: 'cert' });
      await W(1500);
      await c.narrate(T('4-034'));
      await W(2000);
      c.sms('unknown', T('4-035'), '11/19 20:52', '4-035');
      c.flag('minseok4');
    },
  });

  // 녹음 앱: 지환 어머니 인터뷰
  d.register({ id: 'c4_voice', quiet: true, when: (s) => on4(s) && s.flags.minseok4, run: async (c) => { c.unlock('voice'); await c.narrate(T('4-036')); } });
  d.register({ id: 'c4_story', when: (s) => on4(s) && s.flags.img_story, run: async (c) => c.narrate(T('4-041')) });
  d.register({
    id: 'c4_jaemin',
    when: (s) => on4(s) && s.flags.heardJaemin,
    async run(c) {
      await c.wait(1500);
      c.sms('unknown', T('4-045'), '11/19 21:31', '4-045');
      await c.wait(1200);
      await c.narrate(T('4-046'));
    },
  });
  d.register({ id: 'c4_hidden', when: (s) => on4(s) && s.flags.rec_r2, run: async (c) => { c.flag('hiddenSeen'); await c.narrate([T('4-052'), T('4-053')]); } });
  d.register({
    id: 'c4_group',
    when: (s) => on4(s) && s.flags.img_group,
    async run(c) {
      c.sms('unknown', T('4-055'), '11/19 21:44', '4-055');
      await c.wait(1300);
      await c.narrate([T('4-056'), T('4-057')]);
    },
  });
  d.register({ id: 'c4_q43', quiet: true, when: (s) => on4(s) && s.flags.img_groupBack, run: async (c) => c.openQuestion('q43') });

  // 시계 찬 아이의 이름으로 복구 폴더가 열린다
  d.register({ id: 'c4_rec', when: (s) => on4(s) && solved(s, 'q43'), run: async (c) => { c.flag('recVisible'); await c.narrate(T('4-060')); } });
  d.register({
    id: 'c4_tape',
    when: (s) => on4(s) && s.flags.img_img13,
    async run(c) {
      c.clock('11/19 23:20');
      c.sms('unknown', T('4-066'), '11/19 23:20', '4-066');
      await c.wait(1200);
      const o = O('4-067o');
      const pick = await c.choice('답장', o, { thread: 'unknown' });
      if (pick < 2) c.reply('unknown', o[pick], '11/19 23:21');
      c.stat(pick === 1 ? 'dong' : 'kyung');
      await c.wait(pick === 2 ? (c.ui.fast ? 100 : 3000) : 1300);
      const id = ['4-068', '4-069', '4-070'][pick];
      c.sms('unknown', T(id), pick === 2 ? '11/19 23:24' : '11/19 23:22', id);
      await c.wait(1500);
      await c.narrate([T('4-071'), T('4-072')]);
    },
  });
  d.register({ id: 'c4_q44', quiet: true, when: (s) => on4(s) && s.fired.c4_tape, run: async (c) => c.openQuestion('q44') });

  // 숨은 진실 (선택): 복구 폴더 앞쪽 사진, 녹음 목록 맨 아래
  // 숨은 진실은 4장에서 놓쳐도 최종장까지 찾을 수 있어야 한다 (진짜 엔딩 조건)
  const from4 = (s) => s.chapter >= 4 && !!ch4Content();
  d.register({ id: 'c4_h1', when: (s) => from4(s) && (s.flags.img_old1 || s.flags.img_old2 || s.flags.img_old3), run: async (c) => { c.flag('H1'); await c.narrate(T('4-078')); } });
  d.register({ id: 'c4_h3', when: (s) => from4(s) && s.flags.heardShout, run: async (c) => { c.flag('H3'); await c.narrate(T('4-080')); } });

  d.register({ id: 'c4_label', quiet: true, when: (s) => on4(s) && solved(s, 'q44'), run: async (c) => c.narrate(T('4-074')) });

  d.register({
    id: 'c4_ready',
    when: (s) => on4(s) && ['q41', 'q42', 'q43', 'q44'].every((q) => solved(s, q)),
    async run(c) {
      await c.wait(1200);
      await c.narrate([T('4-081'), T('4-082'), T('4-083'), T('4-084')]);
      c.state.submissions.s4 = c.state.submissions.s4 || { tries: 0, passed: false };
      await c.narrate(T('4-ready'));
    },
  });
  d.register({ id: 'c4_pass', when: (s) => on4(s) && s.submissions.s4 && s.submissions.s4.passed, run: async (c) => c.narrate([T('4-091'), T('4-092'), T('4-093')]) });

  // 한밤의 전화
  d.register({
    id: 'c4_night',
    when: (s) => on4(s) && s.fired.c4_pass,
    async run(c) {
      await c.timeskip('11/20 02:13', 'night');
      const pick = await c.choice(T('4-094q'), O('4-094o'));
      if (pick === 0) await c.dialogue('통화 중 · 발신자 정보 없음', [{ who: '발신자 정보 없음', text: T('4-095') }]);
      await c.wait(1500);
      c.sms('unknown', T('4-096'), '11/20 02:15', '4-096');
      await c.wait(1600);
      c.sms('unknown', T('4-097'), '11/20 02:15', '4-097');
      await c.wait(2200);
      c.sms('unknown', T('4-098'), '11/20 02:17', '4-098');
      await c.wait(900);
      const o = O('4-099o');
      const p2 = await c.choice('답장', o, { thread: 'unknown' });
      if (p2 < 2) c.reply('unknown', o[p2], '11/20 02:18');
      c.stat(p2 === 0 ? 'dong' : 'kyung');
      await c.wait(p2 === 2 ? (c.ui.fast ? 100 : 3000) : 1300);
      const id = ['4-100', '4-101', '4-102'][p2];
      c.sms('unknown', T(id), p2 === 2 ? '11/20 02:21' : '11/20 02:19', id);
      await c.wait(1800);
      await c.narrate(T('4-102a'));
    },
  });

  d.register({
    id: 'c4_end',
    when: (s) => on4(s) && s.fired.c4_night,
    async run(c) {
      await c.wait(1200);
      await c.narrate(T('4-104'));
      c.ui.teaser = ch4Content().teaser;
      await c.chapterEnd({ chapter: 4, title: ch4Content().title, question: T('4-endq') });
    },
  });
}

// ─────────────── 5장 · 11월 6일 밤 ───────────────
// 4장 결론으로만 열리는 암호문(ch5) 안의 대사를 쓴다.
export function registerChapter5(d) {
  const on5 = (s) => s.chapter === 5 && !!ch5Content();
  const O = (id) => ch5Content().texts[id];
  const sister = (c, id, time, text, extra = {}) => c.chat('sister', { id, time, from: '서지현', text: text || T(id), ...extra });
  const me = (c, chat, id, time, text) => c.chat(chat, { id, time, from: '서진우', text });

  d.register({
    id: 'c5_start',
    when: (s) => on5(s),
    async run(c) {
      const W = (ms) => c.wait(c.ui.fast ? 60 : ms);
      c.clock('11/20 07:10');
      await c.chapterTitle({ kicker: 'CHAPTER 5', title: '11월 6일 밤', sub: '진우가 마지막으로 나간 밤.' });
      await c.narrate(T('5-001'), { scene: 'morning' });
      me(c, 'sister', '5-002', '11/20 07:15', T('5-002'));
      c.open('messenger', 'sister');
      await W(2600);
      sister(c, '5-003', '11/20 07:31');
      await W(900);
      const pick = await c.choice(T('5-004q'), O('5-004o'));
      me(c, 'sister', '5-004s', '11/20 07:32', O('5-004s')[pick]);
      await W(2400);
      sister(c, pick === 0 ? '5-005' : '5-006', '11/20 07:40');
      await W(1600);
      sister(c, '5-007', '11/20 07:41');
      await W(1800);
      const t = ch5Content().sisterC27;
      sister(c, t.id, '11/20 07:43', t.text);
      await W(3000);
      c.sms('unknown', T('5-009'), '11/20 08:10', '5-009');
      await W(1400);
      c.unlock('settings');
      await c.narrate(T('5-010'));
    },
  });

  // 설정에서 포토릴레이를 찾는다
  d.register({
    id: 'c5_relay',
    when: (s) => on5(s) && s.flags.relaySeen,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 900);
      await c.narrate(T('5-012'));
      const pick = await c.choice(T('5-013q'), O('5-013o'));
      if (pick === 0) {
        c.flag('relayDeleted');
        c.stat('kyung');
        await c.wait(1200);
        c.sms('unknown', T('5-014'), '11/20 08:21', '5-014');
      } else {
        await c.narrate(T('5-015'));
      }
      await c.wait(900);
      c.flag('callLog');
      c.unlock('phone');
      await c.narrate(T('5-016'));
    },
  });

  // 11/6 통화 녹음을 끝까지 들으면
  d.register({
    id: 'c5_call',
    when: (s) => on5(s) && s.flags.rec_rCall,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 1000);
      await c.narrate(T('5-024'));
      if (!c.state.flags.relayDeleted) {
        await c.wait(1500);
        c.sms('unknown', T('5-026'), '11/20 12:20', '5-026');
      }
      await c.wait(1200);
      await c.narrate(T('5-027'));
    },
  });
  d.register({ id: 'c5_q51', quiet: true, when: (s) => on5(s) && s.fired.c5_call, run: async (c) => c.openQuestion('q51') });

  // 부산 알리바이
  d.register({
    id: 'c5_alibi',
    when: (s) => on5(s) && s.questions.q51?.state === 'solved',
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 2000);
      c.sms('unknown', T('5-028'), '11/20 12:41', '5-028');
      await c.wait(1300);
      c.sms('unknown', T('5-029'), '11/20 12:41', '5-029');
      c.flag('browserPost');
      c.unlock('browser');
      await c.wait(900);
      c.open('browser', 'post');
    },
  });
  d.register({
    id: 'c5_exif',
    when: (s) => on5(s) && s.flags.exif_post,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 1200);
      await c.narrate(T('5-032'));
      c.sms('unknown', T('5-033'), '11/20 12:50', '5-033');
      await c.wait(900);
      const o = O('5-034o');
      const pick = await c.choice('답장', o, { thread: 'unknown' });
      c.stat(pick === 0 ? 'dong' : 'kyung');
      if (pick < 2) c.reply('unknown', o[pick], '11/20 12:51');
      await c.wait(pick === 2 ? (c.ui.fast ? 100 : 3000) : 1300);
      const id = ['5-035', '5-036', '5-037'][pick];
      c.sms('unknown', T(id), pick === 2 ? '11/20 12:54' : '11/20 12:52', id);
      await c.wait(1500);
      await c.narrate(T('5-038'));
    },
  });
  d.register({ id: 'c5_q52', quiet: true, when: (s) => on5(s) && s.fired.c5_exif, run: async (c) => c.openQuestion('q52') });
  d.register({ id: 'c5_search', when: (s) => on5(s) && s.questions.q52?.state === 'solved', run: async (c) => { c.flag('searchOn'); await c.narrate(T('5-040t')); } });
  d.register({
    id: 'c5_closed',
    when: (s) => on5(s) && s.flags.searchedOfficial,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 1200);
      await c.narrate(T('5-041'));
      c.flag('routeOn');
      await c.narrate(T('5-042t'));
    },
  });
  d.register({ id: 'c5_route', when: (s) => on5(s) && s.flags.route5, run: async (c) => { await c.wait(c.ui.fast ? 50 : 800); await c.narrate(T('5-044')); } });
  d.register({ id: 'c5_q53', quiet: true, when: (s) => on5(s) && s.fired.c5_route, run: async (c) => c.openQuestion('q53') });

  // 아홉 시: 거래
  d.register({
    id: 'c5_deal',
    when: (s) => on5(s) && s.questions.q53?.state === 'solved',
    async run(c) {
      const st = c.state;
      await c.wait(c.ui.fast ? 50 : 1500);
      await c.timeskip('11/20 18:00', 'night');
      c.sms('unknown', T('5-046'), '11/20 18:00', '5-046');
      await c.wait(c.ui.fast ? 60 : 2200);
      sister(c, '5-047', '11/20 18:20');
      await c.timeskip('11/20 20:48', 'night');
      sister(c, '5-048', '11/20 20:48');
      await c.wait(1200);
      await c.narrate(T('5-049'));
      // 거래 직전을 저장해 둔다: 배드 엔딩에서 여기로 돌아올 수 있게
      const copy = JSON.parse(JSON.stringify(st));
      delete copy.flags.preDeal;
      st.flags.preDeal = toCode(copy);
      c.clock('11/20 21:00');
      c.sms('unknown', T('5-050'), '11/20 21:00', '5-050');
      await c.wait(1500);
      c.sms('unknown', T('5-051'), '11/20 21:00', '5-051');
      await c.wait(1800);
      const relayGone = st.flags.relayDeleted;
      c.sms('unknown', T(relayGone ? '5-052a' : '5-052'), '11/20 21:01', relayGone ? '5-052a' : '5-052');
      await c.wait(800);
      const pick = await c.ui.timedChoice(T('5-053q'), O('5-053o'), 600);
      let outcome = pick;
      if (pick === 0) {
        // 세 번 확인한다. 경계가 동조보다 높거나 같으면 마지막에서 손이 멈춘다
        const asks = O('5-054');
        for (let i = 0; i < 3; i++) {
          if (i === 2 && st.stats.kyung >= st.stats.dong) { await c.narrate(T('5-055')); outcome = 1; break; }
          const ok = await c.choice(asks[i], ['삭제', '취소']);
          if (ok !== 0) { outcome = 1; break; }
        }
        if (outcome === 0) {
          await c.narrate(T('5-056'));
          c.sms('unknown', T('5-057'), '11/20 21:06', '5-057');
          await c.wait(2500);
          st.flags.badEnd5 = true;
          c.ui.badEnd({ title: 'ENDING 1 · 증거를 지운 사람', text: T('5-bad'), snapshot: st.flags.preDeal });
          return;
        }
      }
      if (outcome === 1) {
        c.stat('kyung');
        c.reply('unknown', '지우지 않아.', '11/20 21:02');
        await c.wait(1300);
        c.sms('unknown', T('5-058'), '11/20 21:03', '5-058');
      } else if (outcome === 2) {
        c.stat('kyung');
        await c.narrate(T('5-059'));
        await c.wait(1800);
        c.sms('unknown', T('5-060'), '11/20 21:05', '5-060');
      } else {
        c.sms('unknown', T('5-061'), '11/20 21:10', '5-061');
      }
      await c.wait(2500);
      sister(c, '5-062', '11/20 21:11');
      await c.wait(1500);
      sister(c, '5-063', '11/20 21:12', null, { img: 'chrys' });
      await c.wait(1500);
      await c.narrate(T('5-064'));
      await c.wait(1500);
      await c.dialogue('통화 중 · 서지현', [{ who: '서지현', text: T('5-065') }, { who: '서지현', text: T('5-066') }]);
      c.flag('c5deal');
    },
  });

  d.register({
    id: 'c5_ready',
    when: (s) => on5(s) && s.flags.c5deal && ['q51', 'q52', 'q53'].every((q) => s.questions[q]?.state === 'solved'),
    async run(c) {
      c.state.submissions.s5 = c.state.submissions.s5 || { tries: 0, passed: false };
      await c.narrate(T('5-ready'));
    },
  });
  d.register({ id: 'c5_pass', when: (s) => on5(s) && s.submissions.s5 && s.submissions.s5.passed, run: async (c) => c.narrate([T('5-072'), T('5-073')]) });
  d.register({
    id: 'c5_end',
    when: (s) => on5(s) && s.fired.c5_pass,
    async run(c) {
      await c.timeskip('11/20 23:58', 'night');
      c.sms('unknown', T('5-074'), '11/20 23:58', '5-074');
      await c.wait(2000);
      await c.narrate([T('5-075'), T('5-077')]);
      c.ui.teaser = ch5Content().teaser;
      await c.chapterEnd({ chapter: 5, title: ch5Content().title, question: T('5-endq') });
    },
  });
}

// ─────────────── 최종장 · 재수사 요청서 ───────────────
// 5장 결론으로만 열리는 암호문(ch6) 안의 대사를 쓴다. 엔딩은 다섯 개.
export function registerChapter6(d) {
  const on6 = (s) => s.chapter === 6 && !!ch6Content();
  const O = (id) => ch6Content().texts[id];
  const talk = (pairs) => pairs.map(([who, text]) => ({ who, text }));

  d.register({
    id: 'f_start',
    when: (s) => on6(s),
    async run(c) {
      c.clock('11/21 07:00');
      await c.chapterTitle({ kicker: 'FINAL', title: '재수사 요청서', sub: '28년 동안 아무도 묻지 않은 일.' });
      await c.narrate(T('6-001'), { scene: 'morning' });
      await c.wait(1200);
      c.chat('sister', { id: '6-002', time: '11/21 07:40', from: '서지현', text: T('6-002') });
      await c.wait(1500);
      c.flag('requestOn');
      await c.narrate(T('6-003'));
    },
  });

  // 요청서를 처음 연 뒤: 그날의 나 (선택)
  d.register({
    id: 'f_box',
    when: (s) => on6(s) && s.flags.requestOpened,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 600);
      c.ui.closeModal && c.ui.closeModal();
      await c.narrate([T('6-004'), T('6-005')]);
      c.flag('boxOn');
      const pick = await c.choice(T('6-005q'), O('6-005o'));
      if (pick === 0) c.ui.imageViewer('me1998');
      else c.ui.toast('상자는 사진첩 \'엄마가 보낸 상자\'에서 열어 볼 수 있다.');
    },
  });
  d.register({
    id: 'f_wrist',
    when: (s) => on6(s) && s.flags.img_me1998,
    async run(c) {
      await c.wait(c.ui.fast ? 50 : 1500);
      await c.narrate(T('6-007'));
      c.flag('pickOn');
    },
  });
  // '나'를 찾으면: 1998년 회상
  d.register({
    id: 'f_found',
    when: (s) => on6(s) && s.flags.H4,
    async run(c) {
      await c.narrate(T('6-010'));
      await c.narrate(O('6-flash'), { style: 'flashback' });
      c.clock('11/21 09:30');
      await c.narrate(T('6-020'));
      if (c.state.flags.H2) await c.narrate(T('6-025'));
    },
  });
  // 지워진 줄: '저장됨' 폴더
  d.register({ id: 'f_saved', quiet: true, when: (s) => on6(s) && (s.flags.H3 || s.flags.H4) && s.fired.f_start, run: async (c) => { c.flag('savedHint'); await c.narrate(T('6-021')); } });
  d.register({
    id: 'f_h2',
    when: (s) => on6(s) && s.flags.img_statement,
    async run(c) {
      c.flag('H2');
      await c.wait(c.ui.fast ? 50 : 1500);
      await c.narrate(T('6-024'));
      if (c.state.flags.H4) await c.narrate(T('6-025'));
    },
  });

  // 요청서를 들고 경찰서로 (기회 3번이라 여러 번 돈다)
  d.register({
    id: 'f_go',
    repeat: true,
    when: (s) => on6(s) && s.request && s.request.ready && !s.flags.ending,
    async run(c) {
      const st = c.state;
      const R = st.request;
      R.ready = false;
      const W = (ms) => c.wait(c.ui.fast ? 60 : ms);
      if (!st.flags.wentPolice) {
        st.flags.wentPolice = true;
        await c.narrate(T('6-032'));
        await c.timeskip('11/21 13:30', 'police');
        const gone = st.flags.relayDeleted;
        c.sms('unknown', T(gone ? '6-033a' : '6-033'), '11/21 13:30', gone ? '6-033a' : '6-033');
        await W(900);
        const o = O('6-034o');
        const pick = await c.choice('답장', o, { thread: 'unknown' });
        if (pick === 0) {
          c.reply('unknown', o[0].replace(/"/g, ''), '11/21 13:31');
          await W(1500);
          c.sms('unknown', T('6-035'), '11/21 13:33', '6-035');
          await W(1200);
        }
        c.clock('11/21 14:05');
        await c.dialogue('경찰서 · 이준호 형사', talk(O('6-police')));
      } else {
        await c.dialogue('경찰서 · 이준호 형사', [{ who: '이준호', text: '다시 정리해 오셨네요. 보죠.' }]);
      }
      // 범인 정민석: 다른 칸과 상관없이 잘못된 체포
      if (R.culprit === 1) {
        await c.dialogue('경찰서 · 이준호 형사', [{ who: '이준호', text: T('6-040') }]);
        await c.timeskip('11/28 09:00', 'morning');
        await c.narrate(T('6-041'));
        c.sms('unknown', T('6-042'), '11/28 22:00', '6-042');
        await W(2500);
        c.ui.ending(2, T('6-042'));
        return;
      }
      // 범인 칸에 윤재혁이 오면, 판정 전에 한 번: 선배의 이름
      if (R.culprit === 0 && !st.flags.seniorSeen) {
        st.flags.seniorSeen = true;
        await c.dialogue('경찰서 · 이준호 형사', talk(O('6-senior')));
        await c.narrate(T('6-053'));
        await c.dialogue('경찰서', talk(O('6-senior2')));
      }
      R.tries += 1;
      R.locked = true;
      let ok = true;
      for (const S of ch6Content().request.sections) {
        const r = await checkSubmission(S.id, R.culprit, R.cards[S.id]);
        if (!r.full) ok = false;
      }
      c.state.wrongCount[6] = (c.state.wrongCount[6] || 0) + (ok ? 0 : 1);
      if (!ok) {
        if (R.tries >= 3) {
          await c.dialogue('경찰서 · 이준호 형사', [{ who: '이준호', text: T('6-046') }]);
          c.sms('unknown', T('6-047'), '11/21 23:00', '6-047');
          await W(2000);
          await c.narrate(T('6-048'));
          c.ui.ending(5, T('6-048'));
          return;
        }
        await c.dialogue('경찰서 · 이준호 형사', [{ who: '이준호', text: T('6-043') }]);
        await c.narrate(`제출 기회 ${3 - R.tries}/3. 범인 항목은 더 바꿀 수 없다.`);
        await W(1500);
        c.sms('unknown', T('6-045'), '11/21 15:10', '6-045');
        return;
      }
      // 수리
      await c.narrate(T('6-056'));
      await c.timeskip('11/21 23:41', 'night');
      c.sms('unknown', T('6-057'), '11/21 23:41', '6-057');
      await W(2200);
      if (hiddenCount(st) < 4) {
        c.sms('unknown', T('6-058'), '11/21 23:43', '6-058');
        await W(1500);
        await c.narrate(T(st.flags.H4 ? '6-059b' : '6-059'));
        await c.timeskip('11/24 09:00', 'morning');
        await c.narrate([T('6-060'), T('6-061')]);
        c.ui.ending(4, T('6-061'));
        return;
      }
      // 트루 엔딩: 숨은 진실 넷을 모두 찾았을 때
      c.sms('unknown', T('6-062'), '11/21 23:43', '6-062');
      await W(1500);
      const o = O('6-063o');
      const pick = await c.choice('답장', o, { thread: 'unknown' });
      if (pick === 0) {
        c.reply('unknown', T('6-063r'), '11/21 23:44');
        await W(1800);
        await c.narrate([T('6-064'), T('6-065')]);
      } else {
        await c.narrate([T('6-066'), T('6-067')]);
      }
      await c.timeskip('11/24 09:00', 'morning');
      await c.narrate(T('6-060'));
      c.chat('lee', { id: '6-069', time: '11/24 18:10', from: '이준호', text: T('6-069') });
      await W(2000);
      await c.narrate(T('6-070'));
      c.ui.afterCredits = () => c.ui.banner('모르는 번호', T('6-071'), () => {});
      c.ui.ending(3, T('6-070'));
    },
  });
}
