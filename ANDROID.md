# 안드로이드 앱 빌드와 출시

이 폴더의 `android/`는 Capacitor 8로 만든 안드로이드 프로젝트입니다 (compileSdk·targetSdk 36).
게임 화면은 `npm run build:app`으로 만든 `dist-app/`이 앱 안에 그대로 들어갑니다.

## 준비물 (내 PC)

| 무엇 | 버전 |
|---|---|
| Node.js | 22 이상 |
| Android Studio | 최신 (JDK가 함께 설치됨) |
| 안드로이드 폰 | 개발자 옵션 → USB 디버깅 켜기 |

## 처음 한 번

```bash
npm install
npm run android      # 앱용 빌드 → android에 복사 → Android Studio 열기
```

Android Studio가 열리면 Gradle 동기화가 끝날 때까지 기다린 뒤, 위쪽에서 폰을 고르고 ▶ 실행.

## 코드를 고친 뒤

```bash
npm run sync         # 앱용 빌드 + android에 복사
```

그다음 Android Studio에서 ▶ 다시 실행.

## 앱에서만 달라지는 것

- 진짜 폰의 상태바와 내비게이션 바를 숨기고, 화면 전체를 '진우의 폰'으로 씁니다. 화면 가장자리를 밀면 잠깐 나타납니다.
- 진동은 기기 햅틱을 씁니다.
- 안드로이드 뒤로 가기: 열린 창 닫기 → 앱 안에서 뒤로 → 홈 화면에서는 게임 메뉴.
- 글꼴(Pretendard, 고운바탕, 나눔손글씨 펜)이 앱 안에 들어 있어 인터넷 없이 돌아갑니다.
- 세로 화면 고정.
- 브라우저에서 앱 화면을 미리 보려면 주소 끝에 `?appview`를 붙입니다.

## 출시용 파일 (AAB) 만들기

1. Android Studio → Build → Generate Signed App Bundle or APK → Android App Bundle.
2. 키 저장소(keystore)를 새로 만듭니다. **이 파일과 비밀번호를 잃어버리면 같은 앱을 다시 올릴 수 없습니다.** 저장소(GitHub)에는 절대 올리지 말고 따로 백업하세요.
3. release로 빌드하면 `android/app/release/app-release.aab`가 생깁니다.

## 구글 플레이 출시 순서

1. Play Console 개발자 계정 만들기 (개인, 등록비 25달러 1회, 신원 확인).
2. 앱 만들기 → 앱 이름 '미제 기록', 게임, 무료.
3. **비공개 테스트**: 테스터 12명 이상이 14일 연속 참여해야 정식 출시를 신청할 수 있습니다 (2023년 11월 이후 만든 개인 계정). 테스터는 Play 테스트 링크로 설치해야 합니다.
4. 앱 콘텐츠 작성
   - 콘텐츠 등급 설문 (폭력: 살인·아동 사망을 글로 다룸, 잔혹한 그림 없음) → 15세 정도 예상
   - 데이터 보안: 수집하는 데이터 없음
   - 개인정보처리방침 URL: 웹 빌드에 들어 있는 `privacy.html` 주소 (GitHub Pages)
5. 14일이 지나면 프로덕션 액세스 신청 → 정식 출시.

## 바꿔도 되는 값

- 앱 ID: `capacitor.config.json`의 `appId` (`kr.mijerecord.game`). **한 번 출시하면 바꿀 수 없습니다.** 출시 전에 정하세요.
- 아이콘 원본: `assets/icon-only.png`, `icon-foreground.png`, `icon-background.png` → `npx @capacitor/assets generate --android`로 다시 만들기.
