import { useSyncExternalStore } from 'react';

// 라이트·다크 모드. 처음에는 기기 설정을 따르고, 푸터 토글로 고르면 그걸 기억한다.
// 고른 값은 <html data-theme="light|dark"> 로 걸고 styles.css 가 그걸 보고 색을 바꾼다.
// 화면이 처음 그려지기 전에 index.html 의 짧은 스크립트가 같은 열쇠로 먼저 건다 (하얗게 번쩍이지 않게).
export type Theme = 'light' | 'dark';

const KEY = 'jbob-theme';
/** 브라우저 위쪽 색 (index.html 의 theme-color 와 같은 값) */
const BAR: Record<Theme, string> = { light: '#15803d', dark: '#141513' };

const listeners = new Set<() => void>();
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)');

function chosen(): Theme | null {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : null;
}

/** 지금 보이는 테마 (고른 게 없으면 기기 설정) */
export function theme(): Theme {
  return chosen() ?? (systemDark().matches ? 'dark' : 'light');
}

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    // 저장 공간이 없으면 이번 방문에만 바뀐다
  }
  // 기기 설정과 다르게 골랐으면 브라우저 위쪽 색도 고른 쪽으로 맞춘다
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', BAR[t]));
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  // 고른 게 없을 때 기기 설정이 바뀌면 따라간다
  const media = systemDark();
  media.addEventListener('change', fn);
  return () => {
    listeners.delete(fn);
    media.removeEventListener('change', fn);
  };
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, theme);
}
