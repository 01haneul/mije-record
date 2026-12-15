import './style.css';
import { newState, load, save, clearSave, fromCode } from './engine/state.js';
import { createDirector } from './engine/director.js';
import { createUI } from './ui/ui.js';
import { registerFlow, registerChapter2, registerChapter3, registerChapter4, registerChapter5, registerChapter6 } from './data/flow.js';
import { LAST_CHAPTER } from './data/registry.js';
import { unlock } from './engine/secure.js';
import { setupNative } from './native.js';

if (__APP__) import('./fonts-app.js');

let state = load();
const hasSave = !!state;
if (!state) state = newState();

const root = document.getElementById('app');

function boot(s, saved) {
  const persist = () => save(s);
  const ui = createUI(root, s, persist);
  const director = createDirector({ state: s, ui, persist });
  ui.director = director;
  registerFlow(director);
  registerChapter2(director);
  registerChapter3(director);
  registerChapter4(director);
  registerChapter5(director);
  registerChapter6(director);
  ui.hasSave = saved;

  ui.onStart = (name) => {
    s.name = name;
    persist();
    ui.show({ view: 'blank' });
    director.emit({ type: 'start' });
    afterIntro();
  };
  ui.onContinue = async () => {
    // N장 이후 저장이면 (N-1)장 결론으로 만든 열쇠로 N장을 연다
    for (let n = 2; n <= LAST_CHAPTER; n++) if (s.keys && s.keys[`s${n - 1}`]) await unlock(`ch${n}`, s.keys[`s${n - 1}`]);
    // 예전 체험판 엔딩까지 본 저장: 새 장이 생겼으면 엔딩을 걷고 다음 장으로 이어 간다
    let moreChapters = false;
    if (s.flags.demoDone && s.chapter < LAST_CHAPTER && s.keys && s.keys[`s${s.chapter}`]) {
      delete s.flags.demoDone;
      s.chapter += 1;
      moreChapters = true;
      persist();
    }
    // 예전 데모(암호화 전)에서 1장을 끝낸 저장: 2장 열쇠가 없으니 1장 결론을 한 번 더 제출하게 한다
    if (s.submissions.s1 && s.submissions.s1.passed && !(s.keys && s.keys.s1)) {
      s.submissions.s1 = { tries: 0, passed: false };
      s.chapter = 1;
      ['c1_pass', 'c1_night', 'c1_end'].forEach((k) => delete s.fired[k]);
      delete s.flags.c1done;
      persist();
      setTimeout(() => ui.toast('업데이트로 1장 결론을 한 번 더 제출해야 2장이 열려요'), 800);
    }
    if (s.flags.ending) { ui.show({ view: 'home' }); ui.ending(s.flags.ending); return; }
    if (s.flags.demoDone) { ui.show({ view: 'home' }); ui.demoEnd(); return; }
    ui.show(s.flags.unlocked ? { view: 'home' } : { view: s.flags.phoneOn ? 'lock' : 'blank' });
    director.emit({ type: 'start' });
    if (moreChapters) { setTimeout(() => ui.toast('새 장이 추가됐어요. 이어서 진행합니다.'), 600); director.emit({ type: 'nextChapter' }); }
    if (!s.flags.phoneOn) afterIntro();
  };
  ui.onReset = () => { clearSave(); location.reload(); };
  ui.onLoadCode = (code) => {
    try {
      const loaded = fromCode(code);
      save(loaded);
      location.reload();
    } catch (e) {
      ui.toast(e.message);
    }
  };

  // 인트로(택배·쪽지)가 끝나면 잠금 화면으로
  function afterIntro() {
    const t = setInterval(() => {
      if (s.flags.phoneOn && !s.flags.unlocked && ui.route.view === 'blank') {
        clearInterval(t);
        ui.show({ view: 'poweron' });
        setTimeout(() => ui.show({ view: 'lock' }, 'fade'), ui.fast ? 30 : 2600);
      }
      if (s.flags.unlocked) clearInterval(t);
    }, 100);
  }

  ui.show({ view: 'boot' });
  setupNative(ui);
  window.__mije = { state: s, ui, director };
}

boot(state, hasSave);
