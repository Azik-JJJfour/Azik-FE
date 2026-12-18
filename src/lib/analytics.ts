// 구글 애널리틱스(GA4)로 학생 화면의 방문·페이지 이동·몇 가지 행동을 센다.
// .env 의 VITE_GA_ID(예: G-XXXXXXXXXX)가 없으면 아무것도 하지 않는다. 식당 화면(/owner)과 팀원 기기(src/lib/internal.ts)는 세지 않는다.
// 이름·질문 내용 같은 개인 정보는 보내지 않는다.
import { isInternal } from './internal';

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
  return !!ID && !location.pathname.startsWith('/owner') && !isInternal();
}

/**
 * 통계에 남길 현재 주소. 홈 화면에 추가한 JBOB 로 열면 주소에 유입 경로가 없어서 GA 가 (direct) / (none) 으로 센다.
 * 그래서 홈 화면 앱으로 열렸고 주소에 utm 값이 없으면 utm_source=homescreen&utm_medium=pwa 를 붙여서 보낸다.
 * 실제 주소창 주소는 바꾸지 않고, 이미 홈 화면에 추가해 둔 폰에도 바로 적용된다.
 * (manifest 의 start_url 을 바꾸면 안드로이드 크롬이 다른 앱으로 볼 수 있어서 그쪽은 건드리지 않는다)
 */
function pageLocation() {
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  const url = new URL(location.href);
  if (!standalone || [...url.searchParams.keys()].some((k) => k.startsWith('utm_'))) return url.href;
  url.searchParams.set('utm_source', 'homescreen');
  url.searchParams.set('utm_medium', 'pwa');
  return url.href;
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
  // page_location 도 여기서 정해 둬야 오래 쉬었다 다시 연 세션도 홈 화면 앱으로 잡힌다
  window.gtag('config', ID, { send_page_view: false, page_location: pageLocation() });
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
  window.gtag!('event', 'page_view', { page_path: path, page_location: pageLocation(), page_title: document.title });
}

/** 언어 바꾸기, 챗봇 질문 같은 행동을 센다. 값에는 개인 정보를 넣지 않는다 */
export function track(name: string, params: Record<string, string | number> = {}) {
  if (!on() || !start()) return;
  window.gtag!('event', name, params);
}
