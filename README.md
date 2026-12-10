# Azik-FE

제주대 학식 서비스 JBOB의 프론트엔드 저장소입니다.

- 식당 화면: 대표 폰에서 품절·공지·오늘 메뉴를 입력
- 학생 화면: 식당별 오늘 메뉴, 품절, 긴급 공지 확인

백엔드는 [Azik-BE](https://github.com/Azik-JJJfour/Azik-BE), MCP 서버는 [Azik-MCP](https://github.com/Azik-JJJfour/Azik-MCP)에 있습니다.

## 실행

Node.js 20 이상이 필요합니다.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 배포용 빌드 (dist/)
```

`.env.example`을 `.env`로 복사하고 `VITE_API_BASE`에 백엔드 주소를 넣으면 실제 API를, 비워두면 가짜 데이터를 씁니다.

## 배포 (Vercel)

- `main`에 병합되면 운영 주소로 자동 배포되고, PR마다 미리보기 링크가 PR 댓글로 달립니다
- 설정은 `vercel.json` (Vite 빌드, 모든 주소를 `index.html`로 보내 새로고침해도 화면이 열림)
- 환경변수 `VITE_API_BASE`, `VITE_MCP_URL`은 Vercel 프로젝트 설정 → Environment Variables에서 바꿉니다. 바꾼 뒤에는 다시 배포해야 적용됩니다
- `VITE_API_BASE`가 비어 있으면 배포된 사이트도 가짜 데이터로 동작합니다 (시연용)
- PR마다 GitHub Actions(`.github/workflows/ci.yml`)가 린트와 빌드를 확인합니다

## 구조

```
src/
  api/         타입, 가짜 API(mock.ts), 실제 API 연결(client.ts), 시간·운영 상태 계산
  components/  공통 UI (상단 바, 탭, 세그먼트, 시트, 스낵바)
  styles.css   색·간격 토큰 (녹차 그린 팔레트)
```

화면별 설명은 각 기능이 올라오면서 채웁니다.

## MCP Apps 카드 (Claude 대화 속 JBOB 카드)

`mcp-app/`은 Claude 같은 AI 앱이 JBOB MCP 도구를 부를 때 대화 안에 뜨는 카드 화면입니다 (피그마 'MCP Apps' 페이지).

```bash
npm run build:mcp   # dist-mcp/index.html 한 장으로 빌드
cp dist-mcp/index.html ../Azik-MCP/app/ui/jbob.html
```

빌드한 HTML을 Azik-MCP의 `app/ui/jbob.html`로 복사하면 MCP 서버가 `ui://jbob/app.html`로 내보냅니다. 카드는 도구 결과(`structuredContent`)를 받아 그리므로, 카드를 고치면 다시 빌드해서 Azik-MCP에 같이 올려야 합니다.

| 도구 | 카드 |
|---|---|
| `get_cafeterias` | 지금 운영 중인 식당 목록 (누르면 카드 안에서 메뉴) |
| `get_menu` | 식당 메뉴 (사진·공지·품절), 이번 주면 날짜별 메뉴 |
| `send_feedback` | 의견 보냄 확인 |
