// Microsoft Clarity로 학생·식당 화면의 클릭·스크롤 히트맵과 화면 녹화를 모은다 (어디를 많이 누르는지 보려는 것).
// .env 의 VITE_CLARITY_ID(프로젝트 ID)가 없으면 아무것도 하지 않는다.
// Clarity는 입력칸에 친 글자(PIN 포함)를 기본으로 가려서 보내지 않는다. 화면 이동(주소 변경)은 Clarity가 알아서 따라간다.
// 식당 로그인 링크(/owner/login/:slug)에서는 켜지 않는다: 주소에 든 식당 전용 링크가 기록에 남지 않게.
// 로그인한 뒤 식당 화면(/owner/...)으로 넘어가면 그때 켠다
// 히트맵은 9개월, 화면 녹화는 30일 동안 볼 수 있다 (Clarity FAQ)
const ID = import.meta.env.VITE_CLARITY_ID as string | undefined;

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

let started = false;

/** 화면을 열 때마다 부른다. 처음 한 번만 Clarity 스크립트를 붙인다 */
export function startClarity(path: string) {
  if (started || !ID || path.startsWith('/owner/login/')) return;
  started = true;
  window.clarity =
    window.clarity ||
    function (...args: unknown[]) {
      (window.clarity!.q = window.clarity!.q || []).push(args);
    };
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.clarity.ms/tag/${encodeURIComponent(ID)}`;
  document.head.appendChild(s);
}
