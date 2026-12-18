import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // CSS는 이름을 고정한다. Clarity는 녹화 당시 CSS 주소를 나중에 받으러 오는데,
        // 배포마다 이름(해시)이 바뀌면 예전 파일이 없어서 녹화·열지도가 CSS 없이 깨져 보였다
        assetFileNames: (asset) =>
          asset.names.some((name) => name.endsWith('.css')) ? 'assets/app.css' : 'assets/[name]-[hash][extname]',
      },
    },
  },
})
