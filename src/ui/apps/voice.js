// 녹음: 진우가 남긴 인터뷰 녹음을 자막으로 재생한다. 줄마다 길게 눌러 카드로 저장
import { h, art } from '../h.js';
import { ch4Content, ch5Content } from '../../data/registry.js';
import { icon } from '../art.js';
import { savable, head, largeHead } from './common.js';
import { sfx } from '../sound.js';

let playing = null;

// 한 줄씩 재생. 다른 화면으로 나가면 멈추고, 돌아와서 다시 누르면 이어서 재생
function play(ui, state, rec) {
  if (playing && playing.id === rec.id) return;
  playing = { id: rec.id };
  sfx.key();
  const step = () => {
    if (!playing || playing.id !== rec.id) return;
    const r = ui.route;
    if (!r || r.app !== 'voice' || r.arg !== `rec:${rec.id}`) { playing = null; return; }
    const pos = state.flags[`recpos_${rec.id}`] || 0;
    if (pos >= rec.lines.length) {
      playing = null;
      state.flags[`rec_${rec.id}`] = true;
      ui.change({ type: 'recDone', id: rec.id });
      return;
    }
    const line = rec.lines[pos];
    state.flags[`recpos_${rec.id}`] = pos + 1;
    if (line.flag) state.flags[line.flag] = true;
    ui.change({ type: 'recLine', id: line.id });
    playing.timer = setTimeout(step, ui.fast ? 120 : 2800);
  };
  step();
}

export function voice(ui, state, arg) {
  const c = ch4Content();
  if (!c) return h('div', { class: 'app' });
  if (arg && arg.startsWith('rec:')) {
    const c5 = ch5Content();
    const rec = [...c.recordings, ...(c5 && state.flags.callLog ? [c5.call] : [])].find((x) => x.id === arg.slice(4));
    if (rec) return player(ui, state, rec);
  }
  const list = h('div', { class: 'list scroll' });
  const c5 = ch5Content();
  if (c5 && state.flags.callLog) list.append(h('button', { class: 'row-item rec-row', onclick: () => ui.push('voice', `rec:${c5.call.id}`) },
    h('span', { class: 'rec-dot' }, art(icon.play)), h('div', { class: 'ri-main' }, h('b', { text: c5.call.title }), h('p', { text: `${c5.call.dur} · 통화 자동 녹음` })),
    state.flags[`rec_${c5.call.id}`] ? h('small', { class: 'read-mark', text: '들음' }) : null));
  c.recordings.forEach((rec, i) => {
    if (i === c.recordings.length - 1) list.append(h('p', { class: 'ph-foot', text: '· · ·' }));
    list.append(h('button', { class: 'row-item rec-row', onclick: () => ui.push('voice', `rec:${rec.id}`) },
      h('span', { class: 'rec-dot' }, art(icon.play)),
      h('div', { class: 'ri-main' }, h('b', { text: rec.title }), h('p', { text: `${rec.dur} · 서진우의 휴대폰` })),
      state.flags[`rec_${rec.id}`] ? h('small', { class: 'read-mark', text: '들음' }) : null));
  });
  return h('div', { class: 'app voice-app' }, largeHead(ui, '녹음'), list);
}

function player(ui, state, rec) {
  const pos = state.flags[`recpos_${rec.id}`] || 0;
  const isPlaying = playing && playing.id === rec.id;
  const done = pos >= rec.lines.length;
  const caps = h('div', { class: 'rec-caps scroll' });
  rec.lines.slice(0, pos).forEach((l) => caps.append(h('p', savable(l.id, `녹음 · ${rec.title}`, l.text, { class: 'rec-line' }), h('small', { text: l.who }), l.text)));
  if (!pos) caps.append(h('p', { class: 'rec-empty', text: '재생을 누르면 자막이 나와요.' }));
  requestAnimationFrame(() => { caps.scrollTop = caps.scrollHeight; });
  const bars = h('div', { class: `rec-wave ${isPlaying ? 'on' : ''}` }, ...Array.from({ length: 36 }, (_, i) => h('i', { style: `height:${12 + ((i * 37) % 30)}px;animation-delay:${(i % 9) * 0.07}s` })));
  const btn = h('button', { class: 'primary rec-play', text: done ? '다시 듣기' : isPlaying ? '재생 중…' : pos ? '이어서 재생' : '▶ 재생', disabled: isPlaying,
    onclick: () => { if (done) { state.flags[`recpos_${rec.id}`] = 0; } play(ui, state, rec); ui.refresh(); } });
  return h('div', { class: 'app voice-app' },
    head(ui, rec.title, `${rec.dur} · 자막`),
    h('div', { class: 'rec-player' }, bars, h('div', { class: 'rec-prog' }, h('i', { style: `width:${(pos / rec.lines.length) * 100}%` })), btn),
    caps);
}
