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
`VITE_MCP_URL`에는 배포한 MCP 서버 주소를 넣습니다 ('AI 연결' 화면에서 복사).

주소 뒤에 `?now=12:31`을 붙이면 그 시각(KST)으로 화면을 볼 수 있습니다.

## 구조

```
src/
  api/          타입, 가짜 API(mock.ts), 실제 API 연결(client.ts), 시간·운영 상태·공지 문구(status.ts)
  assets/icons/ 피그마에서 내보낸 아이콘 SVG
  components/   공통 UI (아이콘, 상단 바, 탭, 세그먼트, 시트, 스낵바)
  owner/        식당 화면
  student/      학생 화면
  styles.css    색·간격 토큰 (녹차 그린 팔레트)과 화면 스타일
```

## 화면

피그마 JBOB '프로토타입' 페이지의 화면 번호를 함께 적었습니다.

| 주소 | 화면 |
|---|---|
| `/` | S1 학생 홈 (지금 운영 중 / 전체) |
| `/cafeterias/:id` | S2 식당 상세 (오늘 / 이번 주) |
| `/cafeterias/:id/rate?meal=` | S3 메뉴 평가 |
| `/week` | 주간 메뉴 탭 |
| `/feedback` | S4 건의, 오류 신고 |
| `/claude-guide` | S5 AI 앱 연결 가이드 |
| `/ask` | W0~W2 JBOB에게 물어보기 |
| `/owner/login/:slug` | R1 식당 로그인 (식당 전용 링크 + PIN) |
| `/owner/soldout` | R3 품절 (+ R6 더보기) |
| `/owner/menu` | R2 오늘 메뉴 (교수회관 제외) |
| `/owner/notice` | R4 긴급 공지 |
| `/owner/feedback` | R7 학생 의견 |

가짜 데이터로 식당 화면을 볼 때는 `/owner`에 나오는 시연용 링크(예: `/owner/login/demo-6`, PIN `123456`)를 씁니다.

### 피그마와 다르게 만든 부분 (API에 없음)

- 끼니별 운영 시간·가격·위치·메뉴 코너(돌담 밥상 등)는 API에 없어서 보여주지 않습니다. 운영 상태는 식당 마감 시각(`close_time`)으로만 판단합니다.
- 긴급 공지는 따로 저장하지 않고 품절 기록(대체 메뉴)으로 만듭니다 (api-spec).
- 메뉴 평가는 전용 API가 없어서 의견 글로 보냅니다. 식당 학생 의견 화면의 평가 집계는 뺐습니다.
- 오류 신고 사진 첨부, PIN 바꾸기, 질문 추가 결제는 API가 생기면 붙입니다.
