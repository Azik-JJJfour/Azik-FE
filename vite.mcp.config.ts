import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// MCP Apps 카드 화면 빌드: mcp-app/ → dist-mcp/index.html 한 장 (JS·CSS·아이콘을 모두 안에 넣는다)
// 이 파일을 Azik-MCP 의 app/ui/jbob.html 로 복사하면 Claude 대화 속 카드로 보인다
export default defineConfig({
  root: 'mcp-app',
  plugins: [react(), viteSingleFile()],
  build: { outDir: '../dist-mcp', emptyOutDir: true },
});
