// Microsoft Clarity로 학생 화면의 클릭·스크롤 히트맵과 화면 녹화를 모은다 (어디를 많이 누르는지 보려는 것).
// .env 의 VITE_CLARITY_ID(프로젝트 ID)가 없으면 아무것도 하지 않는다. 식당 화면(/owner)에서는 불러오지 않는다.
// Clarity는 입력칸에 친 글자를 기본으로 가려서 보내지 않는다. 화면 이동(주소 변경)은 Clarity가 알아서 따라간다.
// 히트맵은 9개월, 화면 녹화는 30일 동안 볼 수 있다 (Clarity FAQ)
import { isInternal } from './internal';

const ID = import.meta.env.VITE_CLARITY_ID as string | undefined;

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[] };
  }
}

let started = false;

// Vercel은 새 배포마다 대시보드 미리보기 사진을 찍으러 사이트에 들어온다 (vercel-screenshot).
// 이런 로봇과 자동으로 움직이는 브라우저(navigator.webdriver)는 녹화하지 않는다
const BOT_UA = /vercel|bot\b|crawler|spider|headless|lighthouse/i;

// 배포마다 따로 붙는 주소(jbob-xxxx-rubato2.vercel.app)는 학생이 들어오는 곳이 아니라서 뺀다
const DEPLOY_HOST = /-rubato2\.vercel\.app$/;

function isBot() {
  return navigator.webdriver || BOT_UA.test(navigator.userAgent) || DEPLOY_HOST.test(location.hostname);
}

/** 학생 화면을 열 때마다 부른다. 처음 한 번만 Clarity 스크립트를 붙인다 */
export function startClarity(path: string) {
  if (started || !ID || path.startsWith('/owner') || isBot() || isInternal()) return;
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
