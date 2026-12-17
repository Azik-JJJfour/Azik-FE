// 안내를 끝냈다는 표시. 아이폰은 로그인 링크에서 추가해야 한다는 걸 다시 알려야 해서 v2로 바꿔 모든 식당에 한 번 더 띄운다
export const A2HS_KEY = 'jbob-owner-a2hs-v2';
/** '다음에'를 누르면 이번에 연 동안만 띄우지 않는다 (앱을 다시 열면 또 안내) */
const LATER_KEY = 'jbob-owner-a2hs-later';

// iPadOS는 데스크톱 Safari처럼 'Macintosh'로 알려 오므로 터치 지원으로 가린다
const isIPad = () => /iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** 아이폰·아이패드: 홈 화면 앱이 Safari와 로그인 정보를 따로 둔다 */
export const isIos = () => isIPad() || /iPhone|iPod/.test(navigator.userAgent);

/** 홈 화면에 추가한 아이콘으로 열었는지 */
export const isStandalone = () => {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
};

/** 기기마다 '홈 화면에 추가' 버튼 위치가 달라서 안내 순서도 다르게 */
export function a2hsSteps(): string[] {
  const ua = navigator.userAgent;
  if (isIPad()) return ['위쪽 공유 버튼 누르기', '홈 화면에 추가 누르기'];
  if (/iPhone|iPod/.test(ua)) return ['아래쪽 공유 버튼 누르기', '홈 화면에 추가 누르기'];
  if (/Android/.test(ua)) return ['오른쪽 위 메뉴(⋮) 누르기', "'홈 화면에 추가' 또는 '앱 설치' 누르기"];
  return ['브라우저 메뉴나 공유 버튼 누르기', '홈 화면에 추가 누르기'];
}

/** 휴대폰에서 아직 안내를 끝내지 않았고 홈 화면 앱으로 연 것도 아닐 때 (노트북·데스크톱에서는 띄우지 않음) */
function notAddedYet(): boolean {
  try {
    const isPhone = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    return isPhone && !localStorage.getItem(A2HS_KEY) && !isStandalone();
  } catch {
    return false;
  }
}

/** 식당 화면을 열 때 '홈 화면에 추가' 안내를 띄울지. '방법 보기'를 누르기 전까지, 앱을 열 때마다 띄운다 */
export function shouldAskA2hs(): boolean {
  try {
    return notAddedYet() && !sessionStorage.getItem(LATER_KEY);
  } catch {
    return false;
  }
}

/** 아이폰·아이패드는 PIN을 넣기 전 로그인 링크 화면에서 추가해야 바로가기가 이 링크로 열린다 */
export function shouldAskA2hsOnLogin(): boolean {
  return isIos() && notAddedYet();
}

export function markA2hsDone() {
  try {
    localStorage.setItem(A2HS_KEY, '1');
  } catch {
    /* 저장 못 하면 다음에 다시 안내 */
  }
}

export function markA2hsLater() {
  try {
    sessionStorage.setItem(LATER_KEY, '1');
  } catch {
    /* 저장 못 하면 다음 화면에서 다시 안내 */
  }
}

/**
 * 아이폰에서 홈 화면에 추가하려고 이 식당 로그인 링크를 연다 (?add=1 이면 로그인돼 있어도 넘어가지 않고 안내를 띄운다).
 * Safari가 처음 연 화면의 설정으로 바로가기를 만들어서, 앱 안에서 옮기지 않고 페이지를 새로 연다 (index.html)
 */
export function openLoginForA2hs(slug: string) {
  window.location.assign(`/owner/login/${encodeURIComponent(slug)}?add=1`);
}
