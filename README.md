<p align="center">
  <img src="https://raw.githubusercontent.com/Azik-JJJfour/.github/main/profile/images/hero.png" alt="JBOB" width="560">
</p>

# Azik-FE

**JBOB의 화면**입니다. JBOB은 제주대 학생식당 네 곳의 오늘 메뉴, 품절, 대체 메뉴를 식당이 직접 올리고 학생이 바로 보는 서비스예요.
서비스 소개와 전체 구조는 [조직 README](https://github.com/Azik-JJJfour)에 있습니다.

| 저장소 | 하는 일 |
|---|---|
| **Azik-FE** (여기) | 학생·식당 웹 화면, Claude 대화 속 JBOB 카드 |
| [Azik-BE](https://github.com/Azik-JJJfour/Azik-BE) | 메뉴·품절·의견 API, AI 연동, 운영 도구, 서버 배포 |
| [Azik-MCP](https://github.com/Azik-JJJfour/Azik-MCP) | Claude·ChatGPT 같은 AI 앱이 JBOB을 부르는 MCP 서버 |

운영 주소: https://jbob-rose.vercel.app

- **학생 화면**: 식당별 오늘·주간 메뉴, 품절과 대체 메뉴, 배식 사진, 메뉴 평가, JBOB 채팅, 식당 룰렛, AI 앱 연결 안내
- **식당 화면**: 대표 폰 한 대로 품절·긴급 공지·오늘 메뉴·주간 식단표(사진을 올리면 AI가 읽음)를 올리고 학생 의견과 리포트를 본다

## 실행

Node.js 20 이상이 필요합니다.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 배포용 빌드 (dist/)
```

`.env.example`을 `.env`로 복사하고 `VITE_API_BASE`에 백엔드 주소를 넣으면 실제 API를, 비워두면 더미 데이터를 씁니다.
`VITE_MCP_URL`에는 배포한 MCP 서버 주소를 넣습니다 ('AI 앱에서 JBOB 쓰기' 화면에서 복사).

주소 뒤에 `?now=12:31`을 붙이면 그 시각(KST)으로 화면을 볼 수 있습니다.

## 배포 (Vercel)

- `main`에 병합되면 운영 주소로 자동 배포되고, PR마다 미리보기 링크가 PR 댓글로 달립니다
- 설정은 `vercel.json` (Vite 빌드, 모든 주소를 `index.html`로 보내 새로고침해도 화면이 열림)
- 환경변수 `VITE_API_BASE`, `VITE_MCP_URL`은 Vercel 프로젝트 설정 → Environment Variables에서 바꿉니다. 바꾼 뒤에는 다시 배포해야 적용됩니다
- `VITE_API_BASE`가 비어 있으면 배포된 사이트도 더미 데이터로 동작합니다 (시연용)
- PR마다 GitHub Actions(`.github/workflows/ci.yml`)가 린트와 빌드를 확인합니다

## 구조

```
src/
  api/          타입, 더미 API(mock.ts), 실제 API 연결(client.ts), 시간·운영 상태·공지 문구(status.ts)
  assets/icons/ 피그마에서 내보낸 아이콘 SVG
  components/   공통 UI (아이콘, 제밥이, 상단 바, 탭, 날짜 줄, 시트, 스낵바)
  lib/          번역(i18n), 푸시 알림, 당겨서 새로고침, 방문 분석(GA·Clarity) 등
  owner/        식당 화면
  student/      학생 화면
  styles.css    색·간격 토큰 (녹차 그린 팔레트)과 화면 스타일
```

## 화면

피그마 JBOB '프로토타입' 페이지의 화면 번호를 함께 적었습니다.

| 주소 | 화면 |
|---|---|
| `/` | S1 학생 홈 (지금 여는 식당이 위로) |
| `/cafeterias/:id` | S2 식당 상세 (오늘 / 주간) |
| `/cafeterias/:id/rate?meal=` | S3 메뉴 평가 |
| `/rate` | 평가할 식당·끼니 고르기 |
| `/week` | 주간 메뉴 탭 |
| `/roulette` | 식당 룰렛 |
| `/ask` | W0~W2 JBOB 채팅 |
| `/feedback` | S4 건의, 오류 신고 |
| `/claude-guide` | S5 AI 앱에서 JBOB 쓰기 (Claude · ChatGPT 연결) |
| `/more` | 더보기 |
| `/install` | 홈 화면에 추가하기 |
| `/alerts` | 식당별 푸시 알림 받기 |
| `/privacy` | 개인정보 처리방침 |
| `/owner/login/:slug` | R1 식당 로그인 (식당 전용 링크 + PIN) |
| `/owner/menu` | R2 오늘 메뉴 (교수회관 제외) |
| `/owner/menu/week` | 주간 식단표 (사진을 올리면 AI가 읽어 채움) |
| `/owner/soldout` | R3 품절 (+ R6 더보기) |
| `/owner/notice` | R4 긴급 공지 |
| `/owner/feedback` | R7 학생 의견 (오늘 / 최근 7일) |
| `/owner/feedback/reports` | 리포트 보관함 (PDF로 저장) |
| `/owner/install` | 식당 폰 홈 화면에 추가하기 |

더미 데이터로 식당 화면을 볼 때는 `/owner`에 나오는 시연용 링크(예: `/owner/login/demo-6`, PIN `123456`)를 씁니다.

### 피그마와 다르게 만든 부분 (API에 없음)

- 긴급 공지는 두 가지입니다 (api-spec). 끼니 전체 공지("30분 일찍 마감합니다")는 공지 화면에서 올리고, 품절 공지("탕수육 품절, 군만두로 대체해요")는 품절 화면의 품절 기록(대체 메뉴)으로 만듭니다.
- 메뉴 평가는 전용 API가 없어서 의견 글로 보냅니다. 식당 학생 의견 화면의 평가 집계는 뺐습니다.
- 오류 신고 사진 첨부, 질문 추가 결제는 API가 생기면 붙입니다.

운영 상태·'지금 끼니'는 백엔드의 끼니별 운영 시간(`meal_hours`)으로 계산합니다 (`src/api/status.ts`).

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
