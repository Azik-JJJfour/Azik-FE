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

## 구조

```
src/
  api/         타입, 가짜 API(mock.ts), 실제 API 연결(client.ts), 시간·운영 상태 계산
  components/  공통 UI (상단 바, 탭, 세그먼트, 시트, 스낵바)
  styles.css   색·간격 토큰 (녹차 그린 팔레트)
```

화면별 설명은 각 기능이 올라오면서 채웁니다.
