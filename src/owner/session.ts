import type { OwnerCafeteria } from '../api/types';

const KEY = 'jbob-owner-session';

/** 로그인 응답(POST /api/owner/login)을 그대로 저장한다. 토큰 유효기간 30일 */
export interface OwnerSession {
  token: string;
  cafeteria: OwnerCafeteria;
  /** 로그인한 링크(/owner/login/:slug). 아이폰 홈 화면 추가 안내에서 PIN 화면을 다시 열 때 쓴다. 예전에 로그인한 폰에는 없다 */
  slug?: string;
}

/** 대표 폰 한 대에 한 식당이 로그인한 상태를 유지한다 (홈 화면에 추가해서 쓰는 전제) */
export function loadSession(): OwnerSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as OwnerSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(s: OwnerSession) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 저장 못 하면 이번 방문 동안만 로그인 */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}
