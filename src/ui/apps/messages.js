// 문자와 메신저
import { h, art } from '../h.js';
import { CONTACTS, CHATS, CHAT_ORDER } from '../../data/story.js';
import { photo, icon } from '../art.js';
import { ch3Content } from '../../data/registry.js';
import { savable, avatar, head, largeHead, dayLabel, ampm } from './common.js';

// ── 문자 ──
export function sms(ui, state, thread) {
  if (!thread) {
    const list = h('div', { class: 'list scroll' });
    state.sms.order.forEach((t) => {
      const msgs = state.sms.threads[t];
      const last = msgs[msgs.length - 1];
      const un = state.sms.unread[t];
      list.append(h('button', { class: `row-item ${un ? 'unread' : ''}`, onclick: () => ui.push('sms', t) },
        un ? h('i', { class: 'udot' }) : h('i', { class: 'udot off' }),
        avatar(t === 'unknown' ? '?' : CONTACTS[t], t === 'unknown' ? 'unk' : ''),
        h('div', { class: 'ri-main' },
          h('div', { class: 'ri-top' }, h('b', { text: CONTACTS[t] }), h('small', { text: last.time })),
          h('p', { text: last.text }))));
    });
    return h('div', { class: 'app sms-app' }, largeHead(ui, '메시지', [art(icon.compose)]), list);
  }
  const msgs = state.sms.threads[thread] || [];
  if (!state.smsRead[thread] || state.sms.unread[thread]) {
    queueMicrotask(() => { state.smsRead[thread] = true; state.sms.unread[thread] = 0; ui.change({ type: 'readSms', thread }); });
  }
  const body = h('div', { class: 'thread scroll' }, h('div', { class: 'day', text: '문자 메시지' }));
  let lastDay = '';
  msgs.forEach((mm, k) => {
    const day = mm.time.split(' ')[0];
    if (day !== lastDay) { body.append(h('div', { class: 'day', text: day })); lastDay = day; }
    const label = `${CONTACTS[thread]} · ${mm.time}`;
    const me = mm.from === 'me';
    const next = msgs[k + 1];
    const tail = !next || next.from !== mm.from;
    body.append(h('div', { class: `bubble-row ${me ? 'me' : ''} ${tail ? 'tail' : ''} ${ui.isNew(mm.id) ? 'pop' : ''}` },
      h('div', me ? { class: 'bubble' } : savable(mm.id, label, mm.text, { class: 'bubble' }), mm.text),
      tail ? h('small', { text: mm.time.split(' ')[1] }) : null));
  });
  const lastMe = msgs.length && msgs[msgs.length - 1].from === 'me';
  if (lastMe) body.append(h('small', { class: 'read', text: '읽음' }));
  queueMicrotask(() => { body.scrollTop = body.scrollHeight; });
  const unk = thread === 'unknown';
  return h('div', { class: 'app sms-app' },
    head(ui, '', '', { center: h('div', { class: 'head-person' }, avatar(unk ? '?' : CONTACTS[thread], unk ? 'unk small' : 'small'), h('b', { text: CONTACTS[thread] }), unk ? h('small', { text: '발신번호 표시 제한' }) : null) }),
    body,
    h('div', { class: 'compose' }, h('span', { class: 'round' }, art(icon.plus)), h('div', { class: 'compose-in', text: unk ? '답장은 상대가 말을 걸 때만' : '문자 메시지' }), h('span', { class: 'round' }, art(icon.mic))));
}

// ── 메신저 ──
// 대화방: 3장부터 박선희 님 방이 열리면 암호문 속 메시지로 채운다
function chatOf(state, id) {
  const base = CHATS[id];
  const c3 = ch3Content();
  if (id === 'sunhee' && state.flags.sunheeOpen && c3) return { ...base, locked: null, name: c3.sunheeName, messages: c3.sunhee };
  return base;
}

export function messenger(ui, state, chatId) {
  if (!chatId) {
    const list = h('div', { class: 'list scroll' });
    CHAT_ORDER.forEach((id) => {
      const c0 = chatOf(state, id);
      const c = { ...c0, messages: [...c0.messages, ...((state.chatExtra && state.chatExtra[id]) || [])] };
      const last = c.messages[c.messages.length - 1];
      const group = (c.members || '').includes(',') || /\d+명/.test(c.members || '');
      list.append(h('button', {
        class: `row-item ${c.locked ? 'locked' : ''}`,
        onclick: () => (c.locked ? ui.toast(c.locked) : ui.push('messenger', id)),
      },
      group ? h('span', { class: 'avatar group' }, ...c.name.slice(0, 4).split('').map((ch) => h('i', { text: ch }))) : avatar(c.name),
      h('div', { class: 'ri-main' },
        h('div', { class: 'ri-top' }, h('b', { text: c.name }), h('small', { text: last ? last.time.split(' ')[0] : '' })),
        h('p', { text: c.locked ? '대화방이 잠겨 있습니다' : last ? last.text : '' })),
      c.locked ? h('span', { class: 'mini-lock' }, art(icon.lock)) : state.chatsRead[id] ? null : h('i', { class: 'count', text: 'N' })));
    });
    return h('div', { class: 'app msg-app' },
      h('header', { class: 'msg-head' }, h('button', { class: 'back', 'aria-label': '홈으로', onclick: () => ui.back() }, art(icon.back)), h('b', { text: '채팅' }), h('div', { class: 'head-tools' }, art(icon.search), art(icon.more))),
      list);
  }
  const base = chatOf(state, chatId);
  const c = { ...base, messages: [...base.messages, ...((state.chatExtra && state.chatExtra[chatId]) || [])] };
  const body = h('div', { class: 'thread scroll' });
  let lastDay = '';
  let lastFrom = '';
  c.messages.forEach((mm, k) => {
    const [day, time] = mm.time.split(' ');
    if (day !== lastDay) { body.append(h('div', { class: 'day pill', text: dayLabel(day) })); lastDay = day; lastFrom = ''; }
    const me = mm.from === '서진우';
    const label = me ? `서진우 → ${c.name} · ${mm.time}` : `${mm.from} · ${mm.time}`;
    const bubble = h('div', savable(mm.id, label, mm.text, { class: `bubble ${mm.deleted ? 'deleted' : ''} ${mm.photo || mm.file || mm.img ? 'media' : ''}` }));
    if (mm.img) {
      const im = ch3Content() && ch3Content().images[mm.img];
      const cap = mm.text.replace(/^\[사진\]\s*/, '');
      if (im) bubble.append(h('button', { class: 'photo-thumb', 'aria-label': '사진 크게 보기', onclick: (e) => { e.stopPropagation(); ui.imageViewer(mm.img); } }, h('img', { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(im.svg)}`, alt: im.title })));
      if (cap) bubble.append(h('span', { class: 'cap-text', text: cap }));
    } else if (mm.photo) {
      const cap = mm.text.replace(/^\[사진\]\s*/, '');
      bubble.append(h('button', { class: 'photo-thumb', 'aria-label': '사진 크게 보기', onclick: (e) => { e.stopPropagation(); ui.viewer(mm.id, mm.photo, `${mm.from} · ${mm.time}`); } }, art(photo(mm.id))));
      if (cap) bubble.append(h('span', { class: 'cap-text', text: cap }));
    } else if (mm.file) {
      const m = mm.text.match(/\[파일\]\s*(.+)$/);
      const pre = m ? mm.text.slice(0, m.index).trim() : '';
      if (pre) bubble.append(h('span', { class: 'cap-text', text: pre }));
      bubble.append(h('button', { class: 'file-card', onclick: (e) => { e.stopPropagation(); if (state.flags.ch2Files && mm.id === '1-074') ui.open('files', 'doc'); else ui.toast(mm.file); } },
        art(icon.pdf, 'fc-ico'), h('div', {}, h('b', { text: m ? m[1] : '파일' }), h('small', { text: '유효기간 확인 필요' }))));
    } else {
      bubble.append(document.createTextNode(mm.text));
    }
    const next = c.messages[k + 1];
    const showTime = !next || next.from !== mm.from || next.time.split(' ')[1] !== time;
    const first = lastFrom !== mm.from;
    lastFrom = mm.from;
    body.append(h('div', { class: `msg-row ${me ? 'me' : ''} ${first ? 'first' : ''} ${ui.isNew(mm.id) ? 'pop' : ''}` },
      !me ? (first ? avatar(mm.from, 'small') : h('span', { class: 'av-space' })) : null,
      h('div', { class: 'msg-col' },
        !me && first ? h('b', { class: 'who', text: mm.from }) : null,
        h('div', { class: 'msg-line' }, bubble, showTime ? h('small', { text: ampm(time) }) : null))));
  });
  if (c.after && c.after.length) {
    body.append(h('div', { class: 'inner-voice' }, ...c.after.map((t) => h('p', { text: t }))));
  }
  const markRead = () => {
    if (state.chatsRead[chatId]) return;
    if (body.scrollTop + body.clientHeight >= body.scrollHeight - 8) {
      state.chatsRead[chatId] = true;
      ui.change({ type: 'readChat', id: chatId });
    }
  };
  body.addEventListener('scroll', markRead);
  setTimeout(markRead, 400);
  // 방금 새 메시지가 왔으면 맨 아래로
  const lastMsg = c.messages[c.messages.length - 1];
  if (lastMsg && ui.isNew(lastMsg.id)) requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
  return h('div', { class: 'app msg-app' },
    h('header', { class: 'msg-head chat' },
      h('button', { class: 'back', 'aria-label': '뒤로', onclick: () => ui.back() }, art(icon.back)),
      h('div', { class: 'head-title' }, h('b', { text: c.name }), c.members ? h('small', { text: c.members }) : null),
      h('div', { class: 'head-tools' }, art(icon.search), art(icon.more))),
    body,
    state.chatsRead[chatId] ? null : h('p', { class: 'scroll-hint', text: '끝까지 내려 보세요' }),
    h('div', { class: 'compose' }, h('span', { class: 'round' }, art(icon.plus)), h('div', { class: 'compose-in', text: '이 계정으로는 더 보낼 수 없다' }), h('span', { class: 'round send' }, art(icon.send))));
}
