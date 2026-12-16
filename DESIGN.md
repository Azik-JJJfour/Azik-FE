---
name: JBOB
description: 피그마 '컬러 시안 > 시안 B 녹차 그린'과 제밥이 캐릭터를 따르는 제주대 학생식당 메뉴 서비스(Azik-FE) 디자인 기준.
colors:
  brand: "#15803d"
  brand-soft: "#e8f5ec"
  brand-fill: "#15803d"
  soldout: "#b42318"
  danger-fill: "#b42318"
  ink: "#111111"
  sub: "#6b6b6b"
  muted: "#767676"
  faint: "#9a9a9a"
  line: "#e4e4e2"
  line-strong: "#c9c9c6"
  surface: "#f4f4f2"
  photo: "#e9e9e6"
  bg: "#ffffff"
  canvas: "#eeeeec"
  eye-white: "#ffffff"
  eye-pupil: "#111111"
  brand-dark: "#4cc77f"
  brand-soft-dark: "#173022"
  soldout-dark: "#f97066"
  ink-dark: "#f2f3f0"
  sub-dark: "#a9ada5"
  muted-dark: "#92968e"
  faint-dark: "#6f736b"
  line-dark: "#2e312c"
  line-strong-dark: "#454941"
  surface-dark: "#1e201d"
  photo-dark: "#272a26"
  bg-dark: "#141513"
  canvas-dark: "#0b0c0b"
typography:
  hero:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "32px (웹 40px)"
    fontWeight: 700
    lineHeight: 1.3
  sheet-title:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.35
  title:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "18px"
    fontWeight: 700
    lineHeight: 1.35
  logo:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "18px (넓은 화면 20px)"
    fontWeight: 800
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.5
  caption:
    fontFamily: "Pretendard Variable, Pretendard, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  xs: "6px"
  sm: "8px"
  md: "10px"
  base: "12px"
  lg: "16px"
  sheet: "20px"
  pill: "999px"
spacing:
  pad: "20px (태블릿·웹 32px)"
  screen-phone: "430px"
  container-menu: "1120px"
  container-form: "760px"
  pc-min-width: "875px"
components:
  button:
    backgroundColor: "{colors.brand-fill}"
    textColor: "#ffffff"
    typography: "16px 700"
    rounded: "{rounded.base}"
    height: "52px"
  button-small:
    rounded: "{rounded.sm}"
    height: "36px"
  chip:
    rounded: "{rounded.pill}"
    height: "40px"
    selected: "테두리·글자 {colors.brand}, 굵게"
  segmented:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.md}"
  input:
    rounded: "{rounded.base}"
    height: "52px"
  topbar:
    height: "56px"
  sheet:
    rounded: "{rounded.sheet} (넓은 화면은 가운데 창, 사방 20px)"
  dialog:
    rounded: "{rounded.lg}"
    width: "330px"
---

# JBOB 디자인 기준

## 기준이 어디서 왔나

이 문서가 Azik-FE(학생·식당 화면)의 디자인 기준이다. 실제 값은 `src/styles.css`에 있고, 이 문서는 그 값을 언제·어디에 쓰는지 정리한다.

- **색**: 피그마 '컬러 시안 > 시안 B 녹차 그린'. 다크모드 값은 같은 녹차 그린을 어두운 바탕에 맞춰 정했다.
- **캐릭터**: 피그마의 제밥이 그림들 ('제밥이', '요리사제밥', 'Group 18', 'ai제밥이', '눈감은제밥이', 'Group 21').
- **아이콘**: 피그마에서 내보낸 SVG (`src/assets/icons`, 25개).

시안이 없는 새 화면은 시안을 새로 만들지 않고 아래 토큰·컴포넌트·캐릭터만으로 만든다.

## 색

색은 `src/styles.css`의 CSS 변수만 쓴다 (`var(--brand)` 등). hex를 직접 쓰지 않는다. 새 색이 꼭 필요하면 `:root`에 밝은 값을, 다크모드 블록에 어두운 값을 같이 더한다.

| 토큰 | 쓰는 곳 |
|---|---|
| `--brand` | 브랜드 글자·아이콘, 운영 중, 주간 메뉴의 지금 끼니 제목, 고른 칩·탭의 테두리와 글자, JBOB 로고 |
| `--brand-fill` / `--on-brand` | **글자를 얹는 초록 칸**(주 버튼, 고른 날짜, 평가 버튼, 보내기 버튼)과 그 위 글자. 라이트는 원래 초록 + 흰 글자, 다크는 밝은 초록 + 어두운 글자 |
| `--brand-soft` | 연한 초록 바탕: 고른 탭·언어 |
| `--soldout` | 품절 글자·배지 테두리 |
| `--danger-fill` | 흰 글자를 얹는 빨간 칸 (품절 처리 버튼 등) |
| `--ink` | 본문 글자 |
| `--sub` | 보조 글자·설명 |
| `--muted` / `--faint` | 흐린 글자 / 더 흐린 글자·꺼진 날짜 |
| `--line` / `--line-strong` | 구분선·테두리 / 진한 테두리·마우스 올림 |
| `--surface` | 칸 바탕 (세그먼트, 안내 상자, 빈 사진 칸) |
| `--photo` | 사진이 오기 전 자리 |
| `--bg` | 화면 바탕. 진한 칸(`--ink` 바탕) 위 글자색으로도 쓴다 |
| `--canvas` | 넓은 화면에서 본문 바깥 |
| `--glass` | 웹 위쪽 메뉴 (뒤가 비치는 바탕) |
| `--eye-white` / `--eye-pupil` | 제밥이·로고의 흰자 / 눈동자 (다크모드에서도 그대로) |

**다크모드 초록**: 원래 초록(`#15803d`)은 어두운 바탕에서 묻혀서, 다크모드에서는 글자·아이콘·선택 표시·버튼을 모두 밝은 초록(`#4cc77f`) 하나로 통일한다. 밝은 초록 위에 흰 글자는 읽히지 않으므로 초록 칸 위 글자는 `--on-brand`(다크에서 어두운 초록)를 쓴다. 두 초록을 섞으면 색이 통일되지 않아 보인다.

- 초록 칸 위 글자는 `--on-brand`, 진한 칸(`--ink` 바탕: 알림 막대, 내 말풍선) 위 글자는 `--bg`.
- 사진 위 글자는 흰색, 아래에 검은 그라데이션을 깐다.

## 다크모드

처음에는 기기·브라우저 설정(`prefers-color-scheme`)을 따르고, 푸터 오른쪽의 해·달 토글(`<ThemeToggle>`)로 고르면 그걸 기억해 따른다.

- `src/styles.css` 맨 위에서 같은 변수 이름에 어두운 값을 넣는다. 기기가 다크인데 라이트를 고르지 않았을 때(`@media` + `:root:not([data-theme='light'])`)와 다크를 고른 때(`:root[data-theme='dark']`) 두 곳에 같은 값을 쓴다. 다크 값을 바꾸면 두 곳을 같이 바꾼다. 화면 코드는 바꾸지 않는다.
- 고른 값은 `src/lib/theme.ts`가 `<html data-theme>`와 `localStorage`(`jbob-theme`)에 둔다. `index.html`의 짧은 스크립트가 화면을 그리기 전에 먼저 걸어서 하얗게 번쩍이지 않는다.
- `:root`에 `color-scheme: light dark`를 둬서 입력칸·스크롤 막대도 어두워진다.
- 브라우저 위쪽 색(`theme-color`)은 `index.html`에 밝은 값(`#15803d`)과 어두운 값(`#141513`)을 따로 둔다.
- 파비콘(`public/favicon.svg`)은 다크 탭에서 숟가락만 밝아진다 (SVG 안 `@media`).
- 새 화면을 만들면 다크모드로도 꼭 본다. 특히 `#fff`·`#000`을 바탕에 직접 쓰지 않는다.

## 글자

Pretendard Variable, 자간 0 (로고만 -2%).

| 크기 | 굵기 | 쓰는 곳 |
|---|---|---|
| 40 / 32 | 700 | 홈 인사 문구 (웹 40, 태블릿 32), 웹 채팅 첫 화면 제목 |
| 24 | 700 | 시트 제목, 처리방침 같은 문서의 큰 제목 |
| 18 | 700 · 800 | 위쪽 바 제목, 대화창 제목 · JBOB 로고(800) |
| 16 | 400 · 700 | 본문, 메뉴 이름, 버튼 |
| 15 | 400 · 700 | 넓은 화면의 보조 본문, 메뉴 가격 |
| 14 | 400 · 500 · 700 | 라벨, 칩, 보조 글, 링크 |
| 13 | 400 · 700 | 작은 안내 (당겨서 새로고침, 푸터 로고 줄) |
| 12 | 400 · 700 | 캡션, 운영 시간 줄, 푸터 |

줄간격은 본문 1.5, 제목 1.3~1.35, 긴 안내 1.6~1.7. 단계 밖 크기(11, 19, 22 등)는 새로 쓰지 않는다.

## 파일 구조

웹과 모바일은 파일이 나뉘지 않는다. 같은 화면 코드를 화면 크기에 따라 다르게 배치한다(반응형). 폴더는 **누가 쓰는 화면인지**로 나눈다.

| 폴더 | 내용 |
|---|---|
| `src/student/` | 학생 화면 (홈, 주간 메뉴, 식당 상세, 채팅, 더보기, 평가, 건의, 안내, 개인정보 처리방침). 폰·태블릿·웹이 같은 파일 |
| `src/owner/` | 식당 사장님 화면 (오늘 메뉴, 주간 메뉴, 품절, 공지, 학생 의견) |
| `src/components/` | 여러 화면이 같이 쓰는 조각 (위쪽 바·탭 `ui.tsx`, 푸터, 제밥이, 로고, 끼니 아이콘, 언어 선택, 다크모드 토글, 당겨서 새로고침) |
| `src/lib/` | 화면이 아닌 기능 (번역 `i18n.ts`, 다크모드 `theme.ts`, 새로 불러오기 `refresh.ts`, 새 버전 확인 `version.ts`, 방문 통계) |
| `src/api/` | 서버와 주고받기 (`client.ts`), 가짜 데이터(`mock.ts`, `VITE_API_BASE`가 없을 때), 운영 상태 계산(`status.ts`) |
| `src/styles.css` | 모든 화면의 모양 한 파일. 맨 위 색 토큰과 다크모드, 그 아래 화면별 규칙, 뒤쪽에 화면 크기별 규칙 |

**폰과 웹의 차이는 거의 다 `styles.css`의 `@media`에서 갈린다.** 기본 규칙이 폰 모양이고, 큰 화면 규칙이 그 위에 덮어쓴다. JS로 가르는 곳은 몇 군데뿐이다: 당겨서 새로고침(터치만), 채팅 키보드 대응(`AskPage.tsx`), 홈 화면 추가 안내의 아이폰·안드로이드 판별(`InstallPage.tsx`), 채팅 Enter 보내기(마우스 기기만).

## 틀·간격

- **터치·마우스**: `(pointer: coarse)`는 휴대폰 동작(튕김 끄기, 폰 위쪽 바 지구본), `(hover: hover) and (pointer: fine)`는 PC 동작(창을 좁혀도 875px 태블릿 모양 유지, 마우스 올림 효과).
- **폰** (767px까지): 화면 폭 최대 430, 좌우 여백 20 (`--pad`). 위쪽 바 56, 아래 탭.
- **태블릿** (768~1199px): 아래 탭이 왼쪽 사이드바(220)가 된다. 좌우 여백 32.
- **웹** (1200px부터): 위쪽 헤더 메뉴(64) + 가운데 본문. 메뉴가 있는 화면(홈·주간 메뉴·채팅·더보기·식당 상세)은 본문 폭 1120, 그 밖의 화면(평가·건의·로그인)은 760.
- **1024px부터**: 식당 상세는 사진 왼쪽·메뉴 오른쪽 두 칸, 주간 메뉴는 끼니 세 칸.
- **PC 최소 폭**: 마우스로 쓰는 기기는 창을 좁혀도 875보다 줄지 않고 태블릿 모양을 유지한다 (더 좁히면 가로로 밀어 본다). 터치 기기는 폭대로.
- 간격은 4의 배수(4·8·12·16·20·24·32·40)를 쓴다.

## 모서리

| 값 | 쓰는 곳 |
|---|---|
| 6 | 태그, 품절 배지 |
| 8 | 작은 버튼(36), 세그먼트 안쪽 칸, 사진 썸네일(작은 것) |
| 10 | 세그먼트 바깥, 넓은 화면 메뉴 칸, 지구본 버튼, 교수회관 메뉴 사진 |
| 12 (`--radius`) | 버튼, 입력칸, 사진 칸, 안내 상자, 알림 막대 |
| 16 | 대화창, 넓은 화면의 식당 카드 |
| 20 | 아래에서 올라오는 시트 위쪽 |
| 원형(999) | 칩, 언어 선택 버튼, 예시 질문, 당겨서 새로고침 알약 |

## 아이콘

- 피그마에서 내보낸 SVG를 `src/components/icons.tsx`의 `<Icon name="…" />`으로 쓴다. 파일은 그대로 두고 CSS mask로 글자색(`currentColor`)을 입힌다.
- 크기는 피그마 원래 크기(아래 탭 22, 체크 18, 화살표 16 등)를 따른다.
- 기본색은 글자색. 꺼진 아이콘은 `--muted`, 켜짐은 `--brand`.
- 피그마에 없는 아이콘만 예외로 화면 안에 SVG를 그린다 (언어 선택의 지구본, 다크모드 토글의 해·달). 이모지·특수문자(✓ ✕ ▶)를 아이콘 대신 쓰지 않는다.

## 캐릭터 제밥이

모든 제밥이는 `src/components/Jebap.tsx` 하나로 그린다 (로고만 `BrandIcon.tsx`). 화면 안에 그림을 새로 붙여 넣지 않는다.

| 종류 | 피그마 | 쓰는 곳 | 색 |
|---|---|---|---|
| 제밥이 (`<Jebap />`) | 제밥이 | 홈 카드 사진 없는 칸 | 회색 |
| 요리사 제밥이 (`chef`) | 요리사제밥 | 식당 상세 사진 없는 칸, 당겨서 새로고침 | 회색 / 원래 색 |
| 눈 감은 요리사 (`sad`) | Group 18 | 메뉴가 없을 때: 주간 메뉴의 '아직 올라온 메뉴가 없어요', 홈·식당 상세의 '메뉴 준비 중이에요'·'오늘은 쉬는 날이에요' | 회색 |
| ai 제밥이 (`ai`) | ai제밥이 | 채팅 첫 화면, 당겨서 새로고침, 건의 화면 인사(말풍선) | 원래 색 |
| 요리사 제밥이 움직임 (`chef` + `jebap--alive`) | 요리사제밥 | 사장님 화면 메뉴판 읽는 중 (몸통이 돌고 문구가 3초마다 바뀜) | 원래 색 |
| 로고 (`BrandIcon`) | Group 21 | JBOB 로고 앞, 파비콘 | 원래 색 |

- **빈 상태는 회색** (`--jebap-*` 토큰): 몸·모자·숟가락·눈동자를 회색 톤으로 나눠 칠한다. 한 가지 회색만 쓰면 모자·몸·숟가락이 붙어 세로로 길어 보인다. 라이트에서는 흰자를 바탕색으로 파내고, **다크에서는 흰자를 밝게(`--jebap-eye`)·눈동자를 어둡게 칠한다** (파내면 눈이 뚫린 것처럼 무서워 보인다).
- **채팅·로고는 원래 색** (`jebap--color`): 몸 `--brand`, 숟가락 `--ink`, 흰자·눈동자는 `--eye-white`·`--eye-pupil`로 고정한다. 다크모드에서 숟가락은 밝아지고 눈은 그대로다.
- **움직임** (`jebap--alive`): 몸통만 14초에 한 바퀴 돌고, ai 제밥이는 4초마다 눈동자만 가는 선으로 눌리며 깜빡인다 (피그마 '눈감은제밥이'). 숟가락·손·흰자는 움직이지 않는다. 동작 줄이기 설정이면 멈춘다.
- 몸 모양은 왼쪽이 찌그러져 보이지 않게 고친 것(왼쪽 볼을 넓히고 숟가락·손을 오른쪽으로)을 쓴다.

## 컴포넌트

| 컴포넌트 | 기준 |
|---|---|
| 버튼 `.btn` | 높이 52, 모서리 12, 16 굵게. 주 동작(`.btn--primary`, `--brand-fill`)은 한 화면에 하나. `.btn--outline`은 흰 바탕 + `--line` 테두리 |
| 작은 버튼 `.btn-sm` | 높이 36, 모서리 8, 14 굵게 |
| 칩 `.chip` | 높이 40, 원형. 고르면 `--brand` 테두리·글자 굵게 |
| 끼니 칩 (식당 상세) | 앞에 끼니 아이콘(16). 폰 한 줄에 네 개가 들어가게 좌우 11. 품절은 칩에 표시하지 않는다(글자·빨간 칩·빨간 점 모두 써 봤지만 어수선했다). 품절은 메뉴 목록에서만 취소선과 빨간 '품절' |
| 세그먼트 `<Segmented>` | `--surface` 바탕, 고른 칸은 흰 칸 + 얇은 테두리 |
| 위쪽 바 `<TopBar>` | 높이 56. 왼쪽 제목(홈은 로고), 오른쪽 보조 정보 → 버튼 순. 폰의 언어 선택은 지구본만 |
| 탭 `<TabBar>` | 폰 아래 탭 → 태블릿 사이드바 → 웹 위쪽 메뉴. 웹은 로고 옆에 메뉴, 지구본만 오른쪽 끝 |
| 언어 선택 `<LangPicker>` | 칩 모양 버튼 + 아래로 펼쳐지는 목록. 고른 언어는 `--brand-soft` 바탕·체크 |
| 시트 `<Sheet>` · 대화창 | 폰은 아래에서 올라오고(모서리 20), 넓은 화면은 가운데 창. 대화창 폭 330 |
| 알림 막대 `useSnackbar` | `--ink` 바탕, `--bg` 글자, 3.5초 |
| 당겨서 새로고침 | 채팅을 뺀 화면에서 위쪽 바는 그대로, 본문만 내려간 자리에 제밥이가 바뀌며 '새로고침 중'. 새로고침 중에는 스크롤되지 않는다 |
| 푸터 `<Footer>` | 채팅을 뺀 학생 화면 본문 끝. 내용이 짧으면 화면 맨 아래. 개인정보 처리방침 링크는 굵게. 오른쪽 위에 다크모드 토글 |
| 다크모드 토글 `<ThemeToggle>` | 56×30 원형 스위치, 해·달이 양 끝, 흰 동그라미가 고른 쪽으로 가고 그 쪽 아이콘이 `--brand`. `role="switch"` |
| 주간 메뉴 지금 끼니 | 운영 중인 끼니는 제목(끼니 이름·시간)만 `--brand` 글씨. 칸·테두리·'지금' 배지는 없다. 오늘 끼니는 눌러서 그 끼니 화면으로 |
| 주간 메뉴 신고 | 메뉴 아래 오른쪽 끝에 깃발 + '신고'(13, `--muted`). 누르면 건의 화면(오류 신고)으로 |
| 사진 크게 보기 `<PhotoModal>` | 어두운 배경 위에 사진만. 칸은 사진 비율에 맞추고 남는 곳을 칠하지 않는다. 닫기는 화면 왼쪽 위 X(동그라미 없음), 화살표 없이 옆으로 밀어 넘긴다. 사진 밖을 누르면 닫힌다 |

## 문구

- 화면 문구는 해요체, 문장으로 끝낸다 ("아직 사진이 올라오지 않았어요").
- 식당 정보(찾아오는 길·이용 안내)는 짧은 명사형으로 끝낸다 ("GS25 편의점 안쪽", "공휴일 휴무"). 원문은 Azik-BE `app/seed.py`.
- 법적 문서(개인정보 처리방침)와 푸터 안내 문장은 합니다체.
- 화면 문구는 한국어 원문을 열쇠로 `t('…')`를 거치고, 영·중·일 번역은 `src/lib/i18n.ts`에 같이 넣는다.

## 하지 말 것

- hex 색을 화면 스타일에 직접 쓰지 않는다 (흰 글자 `#fff`와 사진 위 검은 그라데이션만 예외).
- 초록 칸은 `--brand-fill`, 그 위 글자는 `--on-brand`를 쓴다 (`#fff`를 직접 쓰면 다크모드에서 안 읽힌다).
- 제밥이·로고의 흰자를 `--bg`로 칠하지 않는다. 다크모드에서 눈이 뒤집힌다.
- 단계 밖 글자 크기·모서리를 새로 쓰지 않는다.
- 이모지·특수문자를 아이콘 대신 쓰지 않는다.
- 피그마를 고치지 않는다. 화면이 피그마를 따른다.
