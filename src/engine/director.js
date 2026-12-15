// 이야기 진행기: 이벤트를 받아 조건이 맞는 규칙을 한 번씩 실행한다.
import { CONTACTS } from '../data/story.js';

export function createDirector({ state, ui, persist, breath = 9000, idleAfter = 6000 }) {
  const rules = [];
  const queue = [];
  let busy = false;
  // 조용한 규칙(quiet): 곁가지 문자·새 물음 같은 것. 플레이어가 하던 걸 마치고
  // 홈으로 나왔거나 잠시 손을 멈췄을 때만, 그리고 앞 사건에서 숨 돌릴 틈이 지난 뒤에만 온다.
  const BREATH = breath;
  let lastBeat = 0;
  let lastInput = Date.now();
  const calm = (evt) => ui.fast || ((evt.type === 'home' || evt.type === 'idle') && Date.now() - lastBeat > BREATH);

  const ctx = {
    state,
    ui,
    narrate: (lines, opts) => ui.narration(Array.isArray(lines) ? lines : [lines], opts),
    dialogue: (title, lines, opts) => ui.dialogue(title, lines, opts),
    // 시간 건너뛰기: 장면 그림 위에 날짜와 시각만 크게 보여 준다
    async timeskip(t, sceneName) {
      state.clock = t;
      ui.refresh();
      await ui.narration([t.replace(' ', '  ')], { scene: sceneName, style: 'skip' });
    },
    choice: (prompt, options, opts) => ui.choice(prompt, options, opts),
    wait: (ms) => new Promise((r) => setTimeout(r, ui.fast ? Math.min(ms, 30) : ms)),
    clock(t) { state.clock = t; ui.refresh(); },
    unlock(app) { state.apps[app] = true; ui.refresh(); },
    flag(name, value = true) { state.flags[name] = value; },
    stat(kind, n = 1) { state.stats[kind] += n; },
    sms(thread, text, time, id, opts = {}) {
      const t = state.sms.threads[thread] || (state.sms.threads[thread] = []);
      if (id && t.some((x) => x.id === id)) return;
      const mid = id || `${thread}-${t.length}`;
      t.push({ id: mid, from: 'them', text, time });
      ui.markNew(mid);
      state.sms.order = [thread, ...state.sms.order.filter((x) => x !== thread)];
      if (!opts.silent) {
        state.sms.unread[thread] = (state.sms.unread[thread] || 0) + 1;
        ui.banner(CONTACTS[thread], text, () => ui.open('sms', thread));
      }
      if (time && !opts.keepClock) state.clock = time;
      persist();
      ui.refresh();
    },
    reply(thread, text, time) {
      const t = state.sms.threads[thread] || (state.sms.threads[thread] = []);
      const mid = `${thread}-me-${t.length}`;
      t.push({ id: mid, from: 'me', text, time });
      ui.markNew(mid);
      ui.sent && ui.sent();
      persist();
      ui.refresh();
    },
    openQuestion(qid) {
      if (!state.questions[qid]) state.questions[qid] = { state: 'open', wrong: 0 };
      persist();
      ui.refresh();
      ui.question(qid);
    },
    open: (app, arg) => ui.open(app, arg),
    chapterEnd: (info) => ui.chapterEnd(info),
    chapterTitle: (info) => ui.chapterTitle(info),
    // 메신저 대화방에 실시간으로 메시지를 더한다 (2장부터 유진이 진우의 계정으로 보냄)
    chat(chatId, msg) {
      const x = state.chatExtra[chatId] || (state.chatExtra[chatId] = []);
      if (msg.id && x.some((m) => m.id === msg.id)) return;
      x.push(msg);
      ui.markNew(msg.id);
      if (msg.from !== '서진우') {
        state.chatsRead[chatId] = false;
        ui.banner(msg.from, msg.text, () => ui.open('messenger', chatId), 'messenger');
      } else if (ui.sent) ui.sent();
      if (msg.time) state.clock = msg.time;
      persist();
      ui.refresh();
    },
  };

  function register(rule) { rules.push(rule); }

  function emit(evt) {
    queue.push(typeof evt === 'string' ? { type: evt } : evt);
    pump();
  }

  async function pump() {
    if (busy) return;
    busy = true;
    try {
      while (queue.length) {
        const evt = queue.shift();
        let firedAny = false;
        let quietDone = false;
        for (const r of rules) {
          if (state.fired[r.id] && !r.repeat) continue;
          if (r.quiet && (quietDone || !calm(evt))) continue;
          let ok = false;
          try { ok = r.when(state, evt); } catch (e) { console.error(e); }
          if (!ok) continue;
          await r.run(ctx, evt);
          // repeat 규칙(최종장 요청서 제출처럼 여러 번 일어나는 일)은 fired로 막지 않는다
          if (!r.repeat) state.fired[r.id] = 1;
          firedAny = true;
          lastBeat = Date.now();
          if (r.quiet) quietDone = true;
          persist();
          ui.refresh();
        }
        if (firedAny) queue.push({ type: 'tick' });
      }
    } finally {
      busy = false;
    }
  }

  // 손을 멈춘 채 몇 초가 지나면 '쉬는 순간'을 알린다 (겹친 창이 없을 때만)
  const touch = () => { lastInput = Date.now(); };
  if (typeof window !== 'undefined') {
    ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach((t) => window.addEventListener(t, touch, { passive: true, capture: true }));
  }
  const idleTimer = setInterval(() => {
    if (busy || queue.length) return;
    if (ui.isCalm && !ui.isCalm()) return;
    if (Date.now() - lastInput < idleAfter || Date.now() - lastBeat < BREATH) return;
    emit({ type: 'idle' });
  }, 2000);
  if (idleTimer.unref) idleTimer.unref(); // Node(테스트)에서 프로세스가 이 타이머 때문에 끝나지 않는 일 방지

  const stop = () => clearInterval(idleTimer);
  return { register, emit, ctx, stop, get busy() { return busy; } };
}
