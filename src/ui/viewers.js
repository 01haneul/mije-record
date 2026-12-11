// 사진 보기: 메신저 사진 확대, 2004년 앨범 사진 뷰어(확대·이동·자국 찾기)
import { h, clear, art } from './h.js';
import { T, ch2Content } from '../data/registry.js';
import { photo } from './art.js';
import { photoSrc, MARK14 } from './photos2004.js';
import { sfx } from './sound.js';

export function installViewers(k) {
  const { ui, state, modal, closeModal } = k;
  // ── 사진 뷰어: 탭한 곳을 확대 ──
  ui.viewer = (mid, desc, meta) => {
    const img = h('div', { class: 'viewer-img' }, art(photo(mid)));
    let zoom = false;
    img.onclick = (e) => {
      const r = img.getBoundingClientRect();
      img.style.transformOrigin = `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
      zoom = !zoom;
      img.classList.toggle('zoom', zoom);
      if (zoom) cap.classList.add('on');
    };
    const cap = h('p', { class: 'viewer-cap', text: desc });
    const box = h('div', { class: 'viewer' },
      h('div', { class: 'viewer-top' }, h('button', { class: 'viewer-x', 'aria-label': '닫기', text: '×', onclick: closeModal }), h('small', { text: meta })),
      h('div', { class: 'viewer-stage' }, img),
      h('p', { class: 'viewer-tip', text: '사진을 탭하면 확대됩니다' }),
      cap);
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
    setTimeout(() => cap.classList.add('on'), ui.fast ? 0 : 1600);
  };

  // ── 앨범 사진 뷰어: 탭하면 그 자리를 중심으로 ×2 → ×4 → 원래대로, 확대한 채 끌어서 이동 ──
  ui.photoViewer = (n) => {
    const c = ch2Content();
    if (!c) return;
    const meta = c.photos.find((p) => p.n === n);
    const img = h('img', { class: 'pv-img', src: photoSrc(n), alt: meta.caption, draggable: 'false' });
    const stage = h('div', { class: 'pv-stage' }, img);
    const level = h('span', { class: 'pv-level', text: '×1' });
    const voice = h('p', { class: 'viewer-cap' });
    const saveBtn = h('button', { class: 'ghost small', text: '카드로 저장' });
    let z = 1; let tx = 0; let ty = 0; let stareTimer = null;
    const apply = () => {
      const W = stage.clientWidth; const H = stage.clientHeight;
      tx = Math.min(0, Math.max(W - W * z, tx));
      ty = Math.min(0, Math.max(H - H * z, ty));
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
      level.textContent = `×${z}`;
      check();
    };
    // 14번: 끝까지 확대해 배기관 끝을 보면 자국이 보인다
    const check = () => {
      clearTimeout(stareTimer);
      if (n !== 14 || z < 4) return;
      const W = stage.clientWidth; const H = stage.clientHeight;
      const cx = (W / 2 - tx) / (W * z); const cy = (H / 2 - ty) / (H * z);
      if (cx < MARK14.x0 || cx > MARK14.x1 || cy < MARK14.y0 || cy > MARK14.y1) return;
      if (!state.flags.mark14) { state.flags.mark14 = true; voice.textContent = T('2-016v'); voice.classList.add('on'); ui.change({ type: 'mark14' }); }
      stareTimer = setTimeout(() => { if (!state.flags.stare14) { state.flags.stare14 = true; ui.change({ type: 'stare' }); } }, ui.fast ? 200 : 10000);
    };
    let down = null;
    stage.onpointerdown = (e) => { down = { x: e.clientX, y: e.clientY, tx, ty, moved: false }; stage.setPointerCapture(e.pointerId); };
    stage.onpointermove = (e) => {
      if (!down) return;
      const dx = e.clientX - down.x; const dy = e.clientY - down.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) down.moved = true;
      if (down.moved && z > 1) { tx = down.tx + dx; ty = down.ty + dy; img.style.transition = 'none'; apply(); }
    };
    stage.onpointerup = (e) => {
      const d = down; down = null;
      img.style.transition = '';
      if (!d || d.moved) return;
      const r = stage.getBoundingClientRect();
      const px = e.clientX - r.left; const py = e.clientY - r.top;
      const z2 = z === 1 ? 2 : z === 2 ? 4 : 1;
      if (z2 === 1) { tx = 0; ty = 0; } else { tx = px - (px - tx) * (z2 / z) + (r.width / 2 - px); ty = py - (py - ty) * (z2 / z) + (r.height / 2 - py); }
      z = z2;
      sfx.key();
      apply();
    };
    saveBtn.onclick = () => {
      if (n === 14 && state.flags.mark14) ui.saveCard({ cardId: c.photoCard.id, cardLabel: c.photoCard.label, cardText: c.photoCard.text });
      else ui.saveCard({ cardId: `I-${n}`, cardLabel: `사진 ${n}번`, cardText: meta.voice || meta.caption.replace(/^\d+ /, '') });
    };
    const go = (d) => { const m = n + d; if (m >= 1 && m <= 20) { clearTimeout(stareTimer); ui.photoViewer(m); } };
    if (!state.photosSeen[n]) { state.photosSeen[n] = true; ui.change({ type: 'photo', n }); }
    if (meta.voice) { voice.textContent = meta.voice; setTimeout(() => voice.classList.add('on'), ui.fast ? 0 : 900); }
    if (n === 14 && state.flags.mark14) { voice.textContent = T('2-016v'); voice.classList.add('on'); }
    const box = h('div', { class: 'viewer pv' },
      h('div', { class: 'viewer-top' },
        h('button', { class: 'viewer-x', 'aria-label': '닫기', text: '×', onclick: () => { clearTimeout(stareTimer); closeModal(); } }),
        h('div', { class: 'pv-title' }, h('b', { text: meta.caption }), h('small', { text: `2004_산장 · ${n} / 20` })),
        level),
      h('div', { class: 'viewer-stage' }, stage),
      h('p', { class: 'viewer-tip', text: '탭하면 확대 (×2 → ×4), 확대한 채로 끌어서 이동' }),
      voice,
      h('div', { class: 'pv-bar' },
        h('button', { class: 'ghost small', text: '‹ 이전', disabled: n === 1, onclick: () => go(-1) }),
        saveBtn,
        h('button', { class: 'ghost small', text: '다음 ›', disabled: n === 20, onclick: () => go(1) })));
    clear(modal).append(box);
    modal.classList.add('on', 'dark');
    requestAnimationFrame(apply);
  };

}
