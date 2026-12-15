import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { dailyOnly } from '../api/status';
import { kstDate } from '../api/time';
import type { Cafeteria, CafeteriaId, CafeteriaMenus, MealType, MenusQuery } from '../api/types';
import type { TabDef } from '../components/ui';
import { keepFresh } from '../lib/refresh';

export const STUDENT_TABS: TabDef[] = [
  { to: '/', label: '오늘', icon: 'tabHome', also: ['/cafeterias/'] },
  { to: '/week', label: '주간 메뉴', icon: 'tabWeek' },
  { to: '/ask', label: 'JBOB 채팅', icon: 'tabFeedback' },
  { to: '/more', label: '더보기', icon: 'more', also: ['/claude-guide', '/feedback'] },
];

/** 식당마다 정식만 남긴다 (dailyOnly) */
function dailyDays(cafeterias: Cafeteria[], days: { date: string; cafeterias: CafeteriaMenus[] }[]) {
  const fixed = new Set(cafeterias.filter((c) => c.menu_fixed).map((c) => c.id));
  return days.map((d) => ({ ...d, cafeterias: d.cafeterias.map((c) => dailyOnly(c, fixed.has(c.id))) }));
}

type MenusState = {
  key: string;
  cafeterias: Cafeteria[];
  days: { date: string; cafeterias: CafeteriaMenus[] }[];
  error?: string;
};

/**
 * 한 번 받은 메뉴를 조건별로 기억해 둔다 (이 탭이 열려 있는 동안만).
 * 다른 화면에 갔다 오면 기억해 둔 메뉴를 바로 보여주고, 뒤에서 새로 받아 바꿔 끼운다.
 * 그 사이(보통 1초 안) 새로 올라온 사진·품절이 빠져 보일 수 있지만 빈 화면보다 낫다
 */
const remembered = new Map<string, MenusState>();

/** 식당 목록 + 메뉴를 같이 불러오고, 켜 둔 동안 새로 고친다 (품절이 바뀌면 보이게). 실패하면 error 에 문구 */
export function useMenus(query: MenusQuery) {
  const key = JSON.stringify(query);
  const [state, setState] = useState<MenusState | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      Promise.all([api.getCafeterias(), api.getMenus(JSON.parse(key) as MenusQuery)])
        .then(([cafeterias, menus]) => {
          const next = { key, cafeterias, days: dailyDays(cafeterias, menus.days) };
          remembered.set(key, next);
          if (alive) setState(next);
        })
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

  // 조건이 바뀌면 새 결과가 올 때까지 이전 조건의 결과는 보이지 않는다 (같은 조건으로 받아 둔 것은 보여준다)
  return state?.key === key ? state : (remembered.get(key) ?? null);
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

