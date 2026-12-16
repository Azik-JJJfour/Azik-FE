// 구글 애널리틱스(GA4)로 학생 화면의 방문·페이지 이동·몇 가지 행동을 센다.
// .env 의 VITE_GA_ID(예: G-XXXXXXXXXX)가 없으면 아무것도 하지 않는다. 식당 화면(/owner)은 세지 않는다.
// 이름·질문 내용 같은 개인 정보는 보내지 않는다.
const ID = import.meta.env.VITE_GA_ID as string | undefined;

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

let started = false;

function on() {
  return !!ID && !location.pathname.startsWith('/owner');
}

function start() {
  if (started || !on()) return started;
  started = true;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  // gtag.js 는 arguments 객체를 그대로 넣어야 알아본다
  window.gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  // 화면 이동은 직접 센다 (한 페이지 앱이라 자동으로는 첫 화면만 잡힌다)
  window.gtag('config', ID, { send_page_view: false });
  return true;
}

/** 화면이 바뀔 때마다 부른다 */
export function trackPage(path: string) {
  if (!on() || !start()) return;
  window.gtag!('event', 'page_view', { page_path: path, page_location: location.href, page_title: document.title });
}

/** 언어 바꾸기, 챗봇 질문 같은 행동을 센다. 값에는 개인 정보를 넣지 않는다 */
export function track(name: string, params: Record<string, string | number> = {}) {
  if (!on() || !start()) return;
  window.gtag!('event', name, params);
}
