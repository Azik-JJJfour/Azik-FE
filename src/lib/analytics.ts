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
  document.addEventListener('click', onClick, true);
  return true;
}

/**
 * 버튼·링크를 누를 때마다 ui_click 으로 센다. 무엇을 많이 눌렀는지 보려는 것.
 * - area: 누른 곳의 종류 (첫 클래스 이름. 예: tabbar__item 하단 탭, cafe-card 식당 카드, segmented__item 끼니 탭)
 * - target: data-track 값 → 링크면 이동할 주소 → 아니면 버튼 글자(60자까지). 언어마다 글자가 달라지는 곳은 data-track 을 붙인다
 * 입력칸에 쓴 글은 보내지 않는다 (버튼·링크만 본다)
 */
function onClick(e: MouseEvent) {
  if (!on()) return;
  const el = (e.target as Element | null)?.closest?.('a[href], button, [role="button"], summary');
  if (!el) return;
  const href = el instanceof HTMLAnchorElement ? new URL(el.href, location.href) : null;
  const text = (el.getAttribute('aria-label') || (el as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim();
  const target =
    el.getAttribute('data-track') ||
    (href ? (href.origin === location.origin ? href.pathname : href.origin + href.pathname) : text).slice(0, 60);
  window.gtag!('event', 'ui_click', {
    area: (el.getAttribute('class') || el.tagName.toLowerCase()).split(' ')[0],
    target,
    page_path: location.pathname,
  });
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
