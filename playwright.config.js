// 끝까지 플레이하는 테스트 설정. 먼저 npm run build:single 로 dist-single/index.html을 만든다.
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 240_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    viewport: { width: 460, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    // 로컬에 설치된 크롬을 쓰고 싶으면 CHROME_PATH를 지정
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
});
