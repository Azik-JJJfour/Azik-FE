import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { kstDate } from '../api/time';
import type { Cafeteria, CafeteriaId, CafeteriaMenus, MealType, MenusQuery } from '../api/types';
import type { TabDef } from '../components/ui';
import { keepFresh } from '../lib/refresh';

export const STUDENT_TABS: TabDef[] = [
  { to: '/', label: '오늘', icon: 'tabHome' },
  { to: '/week', label: '주간 메뉴', icon: 'tabWeek' },
  { to: '/ask', label: 'JBOB 채팅', icon: 'tabFeedback' },
  { to: '/more', label: '더보기', icon: 'more', also: ['/claude-guide', '/feedback'] },
];

/**
 * 1호관처럼 메뉴가 바뀌는 식당은 매일 똑같이 나오는 일반 메뉴(fixed)를 빼고 정식만 보여준다.
 * 일반 메뉴는 가격이 메뉴마다 달라 정리될 때까지 학생 화면에서 숨긴다. 교수회관은 메뉴 전체가 고정이라 그대로 둔다
 */
function dailyOnly(cafeterias: Cafeteria[], days: { date: string; cafeterias: CafeteriaMenus[] }[]) {
  const keep = new Set(cafeterias.filter((c) => c.menu_fixed).map((c) => c.id));
  return days.map((d) => ({
    ...d,
    cafeterias: d.cafeterias.map((c) =>
      keep.has(c.id) ? c : { ...c, meals: c.meals.map((m) => ({ ...m, items: m.items.filter((i) => !i.fixed) })) },
    ),
  }));
}

/** 식당 목록 + 메뉴를 같이 불러오고, 켜 둔 동안 새로 고친다 (품절이 바뀌면 보이게). 실패하면 error 에 문구 */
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
    const load = () =>
      Promise.all([api.getCafeterias(), api.getMenus(JSON.parse(key) as MenusQuery)])
        .then(([cafeterias, menus]) => alive && setState({ key, cafeterias, days: dailyOnly(cafeterias, menus.days) }))
        .catch(
          (e) =>
            alive &&
            // 새로 고치다 실패하면 보고 있던 메뉴를 그대로 둔다
            setState((s) =>
              s?.key === key && !s.error ? s : { key, cafeterias: [], days: [], error: e instanceof Error ? e.message : String(e) },
            ),
        );
    load();
    const stop = keepFresh(load);
    return () => {
      alive = false;
      stop();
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

