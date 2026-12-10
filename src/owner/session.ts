import type { CafeteriaId } from '../api/types';

const KEY = 'jbob-owner-session';

export interface OwnerSession {
  cafeteriaId: CafeteriaId;
  token: string;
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

export const CAFETERIA_NAME: Record<CafeteriaId, string> = {
  bldg6: '6호관 식당',
  faculty_hall: '교수회관 돌담식당',
  bldg1: '1호관 식당',
};
