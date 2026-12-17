// Hotjar로 학생 화면의 클릭·스크롤 히트맵과 화면 녹화를 모은다 (어디를 많이 누르는지 보려는 것).
// .env 의 VITE_HOTJAR_ID(숫자 사이트 ID)가 없으면 아무것도 하지 않는다. 식당 화면(/owner)에서는 불러오지 않는다.
// Hotjar는 입력칸에 친 글자를 기본으로 가려서 보내지 않는다. 화면 이동(주소 변경)은 Hotjar가 알아서 따라간다.
const ID = Number(import.meta.env.VITE_HOTJAR_ID) || 0;

declare global {
  interface Window {
    hj?: ((...args: unknown[]) => void) & { q?: unknown[] };
    _hjSettings?: { hjid: number; hjsv: number };
  }
}

let started = false;

/** 학생 화면을 열 때마다 부른다. 처음 한 번만 Hotjar 스크립트를 붙인다 */
export function startHotjar(path: string) {
  if (started || !ID || path.startsWith('/owner')) return;
  started = true;
  window.hj =
    window.hj ||
    function (...args: unknown[]) {
      (window.hj!.q = window.hj!.q || []).push(args);
    };
  window._hjSettings = { hjid: ID, hjsv: 6 };
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://static.hotjar.com/c/hotjar-${ID}.js?sv=6`;
  document.head.appendChild(s);
}
