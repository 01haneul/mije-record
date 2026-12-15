# 개발 노트

코드를 고치거나 장을 더할 때 보는 문서입니다. 프로젝트 소개는 [README](../README.md)에 있습니다.

## 폴더 구조

```
src/
  main.js               시작, 저장 불러오기, 이어하기
  native.js             안드로이드 앱일 때만: 상태 표시줄 숨김, 진동, 뒤로 가기 버튼
  engine/
    director.js         이야기 진행기 (조건이 맞는 규칙을 한 번씩 실행, 조용한 규칙은 쉬는 순간에)
    state.js            게임 상태, 자동 저장, 진행 코드 (불러올 때 모양 검사)
    secure.js           정답 해시 판정, 잠긴 장 열기 (AES-GCM)
  data/
    story.js            1장까지의 대사·메모·메시지·질문·폰 속 단서 (공개)
    flow.js             진행 규칙 (시나리오 시트의 '트리거' 칸)
    registry.js         장에 상관없이 질문·제출·대사·단서 찾기 (2장부터는 암호문에서)
    secure.gen.js       자동 생성: 정답 해시와 잠긴 장(2장~) 암호문 (직접 고치지 않음)
  ui/
    ui.js               폰 뼈대: 화면 이동, 상태 표시줄, 알림, 겹치는 창 관리
    clues.js            길게 눌러 카드 저장, 짧게 눌러 생각 떠올리기
    scenes.js           독백, 통화 화면, 장면 대화, 선택지
    puzzles.js          물음 알림, 답하기 창, 장 끝 결론 제출
    chapter.js          장 끝, 장 시작 타이틀, 배드 엔딩, 만든 사람
    request.js          최종장: 재수사 요청서, 단체사진에서 나 찾기, 엔딩 화면, 엔딩 앨범
    menu.js             폰 바깥 게임 메뉴 (설정, 게임 방법)
    viewers.js          사진 확대, 2004년 앨범 뷰어
    apps.js             앱 라우터
    apps/               앱 화면: start(타이틀·잠금·홈), messages, notes, records(파일·사진), board, common
    art.js, valley.js, photos2004.js   그림 (전부 코드로 그린 SVG)
    sound.js            효과음 (파일 없이 Web Audio로 합성)
content/                정답과 2장 원문 (저장소에 올리지 않음)
scripts/
  build-data.mjs        content/ → secure.gen.js (해시·암호화)
  verify-build.mjs      빌드 결과에 2장 원문·정답이 섞였는지 검사, 섞였으면 빌드 실패
tests/
  unit/                 node --test: 정답 판정, 저장 코드 방어, 진행기
  e2e/                  Playwright: 프롤로그부터 진짜 엔딩까지 플레이
```

`ui/` 모듈은 모두 `install○○(k)` 꼴입니다. `ui.js`가 겹치는 창 관리 도구(`exclusive`, `openOverlay`, `closeModal` 등)를 `k`에 담아 넘기고, 각 모듈은 `ui`에 기능을 붙입니다.

## 진행 규칙 쓰는 법

`data/flow.js`의 규칙은 `when(state, event)`가 참이 되는 순간 한 번 실행되고, `state.fired`에 기록됩니다.
조건은 이벤트보다 **상태**로 씁니다. 그래야 새로고침해도 이어서 진행됩니다.

```js
d.register({
  id: 'c1_smsB',
  quiet: true,                       // 곁가지 사건: 읽는 중에는 끼어들지 않는다
  when: (s) => s.chatsRead.k,        // K 대화방을 끝까지 읽었으면
  async run(c) {
    c.sms('unknown', 'K라는 사람, 좋은 사람이야. 진우를 많이 도와줬지.', '11/15 10:20', '1-058');
  },
});
```

`quiet: true`인 규칙은 플레이어가 홈으로 나왔거나 6초 넘게 손을 멈췄을 때, 그리고 앞 사건 뒤 9초가 지났을 때만 옵니다. 한 번에 하나씩만 옵니다.

## 연출 도구 (`c.`)

- `c.narrate(text, { scene: 'parcel' })`: 장면 그림 위 독백. 장면: `parcel`, `police`, `night`, `morning`, `dream`
- `c.dialogue('통화 중 · 이름', lines)`: 제목이 '통화'로 시작하면 전화 화면, 아니면 `{ scene }` 위 자막
- `c.choice(prompt, options, { thread })`: thread가 있으면 문자 답장 키보드
- `c.timeskip('11/14 23:38', 'night')`: 시계를 옮기고 장면 위에 시각만 띄움
- `c.openQuestion('q11')`: 정리 노트에 물음을 펼치고 조용한 알림만 띄움 (창을 바로 열지 않음)

## 폰 속 단서 (생각)

물음이 열려 있는 동안, `THOUGHTS[줄 id]`에 걸린 줄에는 연필 밑줄이 생깁니다. 짧게 누르면 생각이 떠오르고 정리 노트에 쌓입니다. 1장 단서는 `story.js`, 2장부터는 `content/chN.json`의 `thoughts`에 씁니다.

## 새 장을 넣는 법

1. `content/chN.json`에 대사·질문·제출·단서·그림을 쓰고, `content/answers.json`에 `qN1~`, `sN` 정답을 적습니다. 근거 카드 조합이 여러 개 맞으면 `sN.alt`에 추가합니다.
2. `build-data.mjs`가 `chN.json`을 찾아 `s(N-1)` 정답으로 자동 잠급니다. 따로 고칠 것은 없습니다.
3. `data/registry.js`의 `LAST_CHAPTER`와 `CHAPTER_QUESTIONS`를 늘립니다.
4. `data/flow.js`에 `registerChapterN`을 만들고 `main.js`에 등록합니다. 대사는 `T('N-xxx')`로 가져옵니다.
5. `tests/e2e/playthrough.spec.js`에 N장 플레이를 이어 붙입니다.

## 테스트

```bash
npm test                                   # 단위 테스트 (정답 없이 돈다)
npm run test:e2e                           # 끝까지 플레이 (content/answers.json 필요)
CHROME_PATH=/usr/bin/google-chrome npm run test:e2e   # 설치된 크롬으로
```

CI에서 끝까지 플레이 테스트를 돌리려면 저장소 Settings → Secrets and variables → Actions에 `MIJE_ANSWERS`를 만들고 `content/answers.json` 내용을 한 줄로 넣습니다.
