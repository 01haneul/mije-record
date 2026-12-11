import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 빌드 세 가지
//  npm run build         → dist/        웹 (GitHub Pages)
//  npm run build:single  → dist-single/ 한 파일짜리 미리보기
//  npm run build:app     → dist-app/    안드로이드 앱 (글꼴을 앱 안에 넣고 외부 링크를 뺌)
export default defineConfig(({ mode }) => {
  const app = mode === 'app';
  return {
    base: './',
    define: { __APP__: JSON.stringify(app) },
    plugins: [
      ...(process.env.SINGLE ? [viteSingleFile()] : []),
      {
        name: 'app-html',
        transformIndexHtml(html) {
          if (!app) return html;
          return html
            .replace(/\s*<link rel="preconnect"[^>]*>/g, '')
            .replace(/\s*<link rel="stylesheet" href="https:[^>]*>/g, '')
            .replace('content="width=device-width, initial-scale=1"', 'content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no"');
        },
      },
    ],
    build: { outDir: app ? 'dist-app' : process.env.SINGLE ? 'dist-single' : 'dist' },
  };
});
