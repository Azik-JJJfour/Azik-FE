export const A2HS_KEY = 'jbob-owner-a2hs-done';

/** 기기마다 '홈 화면에 추가' 버튼 위치가 달라서 안내 순서도 다르게 */
export function a2hsSteps(): [string, string] {
  const ua = navigator.userAgent;
  // iPadOS는 데스크톱 Safari처럼 'Macintosh'로 알려 오므로 터치 지원으로 가린다
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (iPad) return ['위쪽 공유 버튼 누르기', '홈 화면에 추가 누르기'];
  if (/iPhone|iPod/.test(ua)) return ['아래쪽 공유 버튼 누르기', '홈 화면에 추가 누르기'];
  if (/Android/.test(ua)) return ['오른쪽 위 메뉴(⋮) 누르기', "'홈 화면에 추가' 또는 '앱 설치' 누르기"];
  return ['브라우저 메뉴나 공유 버튼 누르기', '홈 화면에 추가 누르기'];
}

/** 첫 로그인 직후, 휴대폰에서 아직 홈 화면 앱으로 열지 않았으면 안내한다 (노트북·데스크톱에서는 띄우지 않음) */
export function shouldAskA2hs(firstLogin: boolean): boolean {
  try {
    const isPhone = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    return firstLogin && isPhone && !localStorage.getItem(A2HS_KEY) && !window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}
