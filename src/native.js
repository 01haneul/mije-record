// 안드로이드 앱(Capacitor)에서만 쓰는 기능: 진짜 상태바 숨기기, 뒤로 가기 버튼, 햅틱
import { Capacitor, SystemBars } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();

export async function setupNative(ui) {
  // 브라우저에서 앱 화면을 미리 볼 때: 주소 끝에 ?appview
  if (/[?&]appview/.test(location.search)) document.documentElement.classList.add('native-app');
  if (!isNative()) return;
  document.documentElement.classList.add('native-app');
  const [{ App }, { Haptics, ImpactStyle }, { SplashScreen }] = await Promise.all([
    import('@capacitor/app'), import('@capacitor/haptics'), import('@capacitor/splash-screen'),
  ]);

  // 게임 화면이 곧 '진우의 폰'이므로 진짜 폰의 상태바·내비게이션 바는 숨긴다 (가장자리를 밀면 잠깐 보임)
  const hideBars = () => SystemBars.hide().catch(() => {});
  hideBars();
  try { await SplashScreen.hide(); } catch { /* 없음 */ }

  // 진동은 웹 진동 대신 기기 햅틱으로
  ui.haptic = (kind = 'light') => {
    try {
      if (kind === 'buzz') Haptics.vibrate({ duration: 220 });
      else Haptics.impact({ style: kind === 'heavy' ? ImpactStyle.Heavy : ImpactStyle.Light });
    } catch { /* 무시 */ }
  };

  // 안드로이드 뒤로 가기: 열린 창 닫기 → 앱 안에서 뒤로 → 홈에서는 게임 메뉴
  App.addListener('backButton', () => {
    if (ui.closeTopLayer && ui.closeTopLayer()) return;
    const r = ui.route;
    if (r.view === 'app') { ui.back(); return; }
    if (r.view === 'lock' && ui._pad) { ui._pad = false; ui.refresh(); return; }
    ui.gameMenu();
  });

  // 앱을 내렸다 다시 열면 상태바를 다시 숨긴다
  App.addListener('resume', hideBars);
}
