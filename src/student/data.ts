import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { kstDate } from '../api/time';
import type { Cafeteria, CafeteriaId, CafeteriaMenus, MealType, MenuItem, MenusQuery } from '../api/types';
import type { TabDef } from '../components/ui';

export const STUDENT_TABS: TabDef[] = [
  { to: '/', label: '오늘', icon: 'tabHome' },
  { to: '/week', label: '주간 메뉴', icon: 'tabWeek' },
  { to: '/feedback', label: '건의', icon: 'tabFeedback' },
  { to: '/claude-guide', label: 'AI 연결', icon: 'tabLink' },
];

/** 식당 목록 + 메뉴를 같이 불러온다. 실패하면 error 에 문구 */
export function useMenus(query: MenusQuery) {
  const key = JSON.stringify(query);
  const [state, setState] = useState<{
    key: string;
    cafeterias: Cafeteria[];
    days: { date: string; cafeterias: CafeteriaMenus[] }[];
    error?: string;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api.getCafeterias(), api.getMenus(JSON.parse(key) as MenusQuery)])
      .then(([cafeterias, menus]) => alive && setState({ key, cafeterias, days: menus.days }))
      .catch((e) => alive && setState({ key, cafeterias: [], days: [], error: e instanceof Error ? e.message : String(e) }));
    return () => {
      alive = false;
    };
  }, [key]);

  // 조건이 바뀌면 새 결과가 올 때까지 이전 결과를 보이지 않는다
  return state?.key === key ? state : null;
}

/** 하루치 메뉴에서 식당 하나 */
export const menusOf = (days: { cafeterias: CafeteriaMenus[] }[] | undefined, id: CafeteriaId) =>
  days?.[0]?.cafeterias.find((c) => c.id === id);

// ---- 브라우저에 남기는 작은 기록 ----

function read<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장 못 하면 이번 방문 동안만 */
  }
}

const RATED = 'jbob-rated';
const ratedKey = (id: CafeteriaId, meal: MealType) => `${kstDate()}|${id}|${meal}`;

/** 오늘 그 끼니를 평가했는지 (S2-3 '평가 남김') */
export const isRated = (id: CafeteriaId, meal: MealType) => !!read<Record<string, boolean>>(RATED, {})[ratedKey(id, meal)];

export function markRated(id: CafeteriaId, meal: MealType) {
  // 오늘 것만 남긴다
  const today = kstDate();
  const kept = Object.fromEntries(Object.entries(read<Record<string, boolean>>(RATED, {})).filter(([k]) => k.startsWith(today)));
  write(RATED, { ...kept, [ratedKey(id, meal)]: true });
}

const CHAT = 'jbob-chat';
export const CHAT_PER_DAY = 2;

/** 오늘 남은 질문 수. 서버가 알려준 remaining 을 기억해 둔다 */
export function chatRemaining(): number {
  const s = read<{ date: string; remaining: number } | null>(CHAT, null);
  return s?.date === kstDate() ? s.remaining : CHAT_PER_DAY;
}

export const saveChatRemaining = (remaining: number) => write(CHAT, { date: kstDate(), remaining });

/** 교수회관처럼 코너("돌담 밥상" / "돌담 국수")가 있으면 코너별로 묶는다. 코너가 없으면 한 묶음 */
export function byCorner(items: MenuItem[]): { corner: string | null; items: MenuItem[] }[] {
  const groups: { corner: string | null; items: MenuItem[] }[] = [];
  for (const i of items) {
    const g = groups.find((x) => x.corner === i.corner);
    if (g) g.items.push(i);
    else groups.push({ corner: i.corner, items: [i] });
  }
  return groups;
}
