// 이야기 연출: 독백, 통화 화면, 장면 대화, 선택지 (한 번에 하나씩 겹치지 않게)
import { h, clear, art } from './h.js';
import { scene, icon } from './art.js';
import { sfx } from './sound.js';

export function installScenes(k) {
  const { ui, state, overlay, callLayer, exclusive, openOverlay, closeOverlay } = k;
  // 문장은 한 번에 통째로, 살짝 떠오르듯 나타난다.
  function typer(el) {
    return {
      done: true,
      set(text) {
        el.textContent = text;
        el.classList.remove('rise');
        void el.offsetWidth;
        el.classList.add('rise');
      },
      finish() {},
    };
  }

  // 독백: 폰 화면이 흐려지고 생각이 자막처럼 떠오른다. scene이 있으면 장면 그림 위에.
  ui.narration = (lines, opts = {}) => exclusive(() => new Promise((resolve) => {
    // 문자열 하나가 들어와도 줄 배열로 다룬다 (문자열을 글자 단위로 넘기던 버그 방지)
    lines = (Array.isArray(lines) ? lines : [lines]).map(String);
    endCallNow();
    let i = 0;
    const note = opts.style === 'note';
    const text = h('p', { class: note ? 'note-text' : 'narr-text' });
    const t = typer(text);
    const btn = h('button', { class: 'narr-btn' });
    const caret = h('i', { class: 'caret' });
    const parts = [];
    if (opts.scene) parts.push(art(scene(opts.scene), 'scene-bg'));
    if (note) {
      parts.push(h('div', { class: 'note-paper' }, h('div', { class: 'note-tape' }), text));
    } else {
      parts.push(h('div', { class: 'narr' }, h('div', { class: 'narr-head', text: opts.scene ? '' : state.name }), text, caret));
    }
    parts.push(h('div', { class: 'narr-actions' }, btn));
    const label = () => (i === lines.length - 1 ? (opts.button || '계속') : '계속');
    const step = () => { btn.textContent = label(); btn.classList.toggle('action', !!opts.button && i === lines.length - 1); t.set(lines[i]); };
    const advance = () => {
      if (!t.done) { t.finish(); return; }
      i++;
      if (i >= lines.length) { closeOverlay(); resolve(); } else step();
    };
    btn.onclick = (e) => { e.stopPropagation(); advance(); };
    overlay.onclick = () => { if (!t.done) t.finish(); else if (!opts.button || i < lines.length - 1) advance(); };
    const skip = opts.style === 'skip';
    openOverlay(`narr-mode ${opts.scene ? 'with-scene' : ''} ${note ? 'with-note' : ''} ${skip ? 'skip-mode' : ''} ${opts.style === 'flashback' ? 'flashback' : ''}`, ...parts);
    if (skip) {
      text.textContent = lines[0];
      btn.textContent = '계속';
      const done = () => { if (overlay.classList.contains('skip-mode')) { closeOverlay(); resolve(); } };
      btn.onclick = (e) => { e.stopPropagation(); done(); };
      overlay.onclick = done;
      setTimeout(done, ui.fast ? 30 : 2000);
      return;
    }
    if (note && !opts.scene) overlay.prepend(art(scene('parcel'), 'scene-bg'));
    step();
    setTimeout(() => btn.focus(), 30);
  }).finally(() => { overlay.onclick = null; }));

  // ── 통화 화면 ──
  let call = null;
  k.inCall = () => !!call;
  let callCloseTimer = null;
  function ensureCall(name) {
    clearTimeout(callCloseTimer);
    if (call && call.name === name) return call;
    endCallNow();
    let sec = 0;
    const timeEl = h('div', { class: 'call-time', text: '00:00' });
    const caps = h('div', { class: 'call-caps' });
    const tick = setInterval(() => { sec++; timeEl.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`; }, 1000);
    const btn = (ic, label, cls = '') => h('div', { class: `call-btn ${cls}` }, art(icon[ic]), h('small', { text: label }));
    clear(callLayer).append(
      h('div', { class: 'call-bg' }),
      h('div', { class: 'call-top' },
        h('div', { class: 'call-avatar', text: name[0] }),
        h('div', { class: 'call-name', text: name }),
        timeEl),
      caps,
      h('div', { class: 'call-grid' }, btn('mute', '소리 끔'), btn('keypad', '키패드'), btn('speaker', '스피커')),
      h('div', { class: 'call-end' }, art(icon.hangup)),
    );
    callLayer.classList.add('on');
    sfx.ring();
    call = { name, caps, tick };
    return call;
  }
  function endCallNow() {
    clearTimeout(callCloseTimer);
    if (!call) return;
    clearInterval(call.tick);
    call = null;
    callLayer.classList.remove('on');
    sfx.hang();
    setTimeout(() => { if (!call) clear(callLayer); }, 400);
  }
  k.endCallNow = endCallNow;
  const endCallSoon = () => { clearTimeout(callCloseTimer); callCloseTimer = setTimeout(endCallNow, 500); };

  ui.dialogue = (title, lines, opts = {}) => exclusive(() => new Promise((resolve) => {
    const isCall = title.startsWith('통화');
    let i = 0;
    const btn = h('button', { class: 'narr-btn', text: '계속' });
    let capBox;
    if (isCall) {
      const c = ensureCall(title.split('·').pop().trim());
      capBox = c.caps;
      openOverlay('call-mode', h('div', { class: 'narr-actions' }, btn));
    } else {
      endCallNow();
      capBox = h('div', { class: 'subs' });
      openOverlay('narr-mode with-scene dlg-mode', art(scene(opts.scene || 'police'), 'scene-bg'),
        h('div', { class: 'place', text: title }), capBox, h('div', { class: 'narr-actions' }, btn));
    }
    let t = null;
    const add = () => {
      const l = lines[i];
      const me = l.who === state.name;
      const p = h('span');
      capBox.querySelectorAll('.cap').forEach((x, k, all) => { x.classList.toggle('old', k < all.length); if (k < all.length - 2) x.remove(); });
      capBox.append(h('div', { class: `cap ${me ? 'me' : ''}` }, h('b', { text: me ? '나' : l.who }), p));
      t = typer(p);
      t.set(l.text);
      btn.textContent = i === lines.length - 1 ? (opts.button || '계속') : '계속';
    };
    const advance = () => {
      if (t && !t.done) { t.finish(); return; }
      i++;
      if (i >= lines.length) {
        closeOverlay();
        if (isCall) endCallSoon();
        resolve();
      } else add();
    };
    btn.onclick = (e) => { e.stopPropagation(); advance(); };
    overlay.onclick = advance;
    add();
  }).finally(() => { overlay.onclick = null; }));

  // 제한 시간 선택지: 실제 시간으로 줄어드는 타이머. 시간이 다 되면 -1
  ui.timedChoice = (prompt, options, seconds) => exclusive(() => new Promise((resolve) => {
    let left = seconds;
    const clock = h('div', { class: 'timer-big', text: '' });
    const fmt = () => { clock.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(Math.floor(left % 60)).padStart(2, '0')}`; };
    fmt();
    let done = false;
    const finish = (idx) => { if (done) return; done = true; clearInterval(tick); closeOverlay(); resolve(idx); };
    const step = ui.fast ? 0.1 : 1;
    const tick = setInterval(() => { left = Math.max(0, left - (ui.fast ? 1 : 1)); fmt(); if (left <= 0) finish(-1); }, step * 1000);
    const btns = options.map((o, idx) => h('button', { class: 'choice-btn', onclick: () => { sfx.key(); finish(idx); } }, h('span', { text: o })));
    openOverlay('narr-mode think-mode timer-mode', h('div', { class: 'think' }, clock, h('div', { class: 'think-q', text: prompt }), ...btns, h('p', { class: 'timer-note', text: '아무것도 고르지 않으면, 시간이 끝난다.' })));
  }));

  // 선택지: 통화 중이면 통화 화면 위에, 문자 답장이면 키보드 추천어로, 그 밖엔 생각으로
  ui.choice = (prompt, options, opts = {}) => exclusive(() => new Promise((resolve) => {
    // 문자 답장은 문자 앱에서: 사진 뷰어 같은 창이 떠 있으면 닫고 넘어간다
    if (opts.thread) { k.closeModal(); ui.open('sms', opts.thread); }
    const pick = (idx) => { closeOverlay(); resolve(idx); };
    const btns = options.map((o, idx) => h('button', { class: 'choice-btn', onclick: () => { sfx.key(); pick(idx); } }, h('span', { text: o })));
    if (opts.thread) {
      const keys = h('div', { class: 'kb-keys' });
      ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ'].forEach((row) => keys.append(h('div', { class: 'kb-row' }, ...[...row].map((k) => h('i', { text: k })))));
      keys.append(h('div', { class: 'kb-row' }, h('i', { class: 'wide', text: '123' }), h('i', { class: 'space', text: '간격' }), h('i', { class: 'wide', text: '↵' })));
      openOverlay('kb-mode', h('div', { class: 'kb' }, h('div', { class: 'kb-title', text: '답장할 말을 고르세요' }), h('div', { class: 'kb-sugg' }, ...btns), keys));
    } else if (call) {
      clearTimeout(callCloseTimer);
      openOverlay('call-mode call-choice', h('div', { class: 'think' }, h('div', { class: 'think-q', text: prompt }), ...btns));
    } else {
      openOverlay('narr-mode think-mode', h('div', { class: 'think' }, h('div', { class: 'think-q', text: prompt }), ...btns));
    }
  }));

}
