import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { dailyOnly } from '../api/status';
import { addDays, isoWeekday, kstDate } from '../api/time';
import type { Cafeteria, CafeteriaId, CafeteriaMenus, MealType, MenuItem, MenusQuery } from '../api/types';
import type { JebapSign } from '../components/Jebap';
import type { TabDef } from '../components/ui';
import { lang } from '../lib/i18n';
import { keepFresh } from '../lib/refresh';

export const STUDENT_TABS: TabDef[] = [
  // label 은 한국어 원문. TabBar 가 고른 언어로 바꿔 보여준다
  { to: '/', label: '오늘', icon: 'tabHome', also: ['/cafeterias/'] },
  { to: '/week', label: '주간 메뉴', icon: 'tabWeek' },
  { to: '/ask', label: 'JBOB 채팅', icon: 'tabFeedback' },
  { to: '/more', label: '더보기', icon: 'more', also: ['/claude-guide', '/install', '/feedback'] },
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

/**
 * 받은 메뉴를 브라우저에도 남겨서, 앱을 새로 열었을 때도 서버 답(1초쯤)을 기다리지 않고 바로 그린다.
 * 날짜가 바뀌면 쓰지 않는다. 품절·사진은 새로 받은 값으로 곧 바뀐다
 */
const STORED = 'azik-menus:';
const storedKey = (key: string) => `${STORED}${kstDate()}:${key}`;

function loadStored(key: string): MenusState | null {
  try {
    return JSON.parse(localStorage.getItem(storedKey(key)) ?? 'null') as MenusState | null;
  } catch {
    return null;
  }
}

function saveStored(next: MenusState) {
  try {
    const mine = storedKey(next.key);
    // 지난 날짜에 남긴 메뉴는 지운다
    for (const k of Object.keys(localStorage)) if (k.startsWith(STORED) && !k.startsWith(`${STORED}${kstDate()}:`)) localStorage.removeItem(k);
    localStorage.setItem(mine, JSON.stringify(next));
  } catch {
    // 저장 공간이 없으면 기억만 못 한다
  }
}

function rememberedOf(key: string): MenusState | null {
  const hit = remembered.get(key) ?? loadStored(key);
  if (hit) remembered.set(key, hit);
  return hit;
}

/** 식당 목록 + 메뉴를 같이 불러오고, 켜 둔 동안 새로 고친다 (품절이 바뀌면 보이게). 실패하면 error 에 문구 */
/** 조건 하나로 메뉴를 받아 기억해 둔다 */
const pending = new Map<string, Promise<MenusState>>();
function fetchMenus(key: string): Promise<MenusState> {
  // 같은 조건을 이미 받는 중이면 그 결과를 같이 기다린다 (미리 받기와 화면이 겹쳐도 한 번만 부른다)
  const running = pending.get(key);
  if (running) return running;
  const query = JSON.parse(key) as MenusQuery;
  const job = Promise.all([api.getCafeterias(query.lang), api.getMenus(query)])
    .then(([cafeterias, menus]) => {
      const next = { key, cafeterias, days: dailyDays(cafeterias, menus.days) };
      remembered.set(key, next);
      saveStored(next);
      return next;
    })
    .finally(() => pending.delete(key));
  pending.set(key, job);
  return job;
}

/** 학생 화면이 쓰는 두 조건: 오늘 모든 식당, 이번 주·다음 주 모든 식당. 식당 하나는 여기서 골라 쓴다 */
export const TODAY: MenusQuery = {};
export function twoWeeks(): MenusQuery {
  const today = kstDate();
  const monday = addDays(today, 1 - isoWeekday(today));
  return { from: monday, to: addDays(monday, 13) };
}

/** 앱을 열 때 두 조건을 미리 받아 둔다. 다른 화면으로 넘어가면 기다리지 않고 바로 그린다 */
export function warmMenus() {
  for (const q of [TODAY, twoWeeks()]) fetchMenus(keyOf(q)).catch(() => undefined);
}

/** 고른 언어도 조건에 넣는다 (한국어가 아니면 서버가 번역을 붙여 준다) */
const keyOf = (query: MenusQuery) => {
  const l = lang();
  return JSON.stringify(l === 'ko' ? query : { ...query, lang: l });
};

export function useMenus(query: MenusQuery) {
  const key = keyOf(query);
  const [state, setState] = useState<MenusState | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetchMenus(key)
        .then((next) => alive && setState(next))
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
  return state?.key === key ? state : rememberedOf(key);
}

/** 하루치 메뉴에서 식당 하나 */
/**
 * 메인 메뉴를 앞에, 밥·김치·곁들이 국 같은 기본 반찬(basic)은 뒤로 나눈다 (각자 메뉴판 순서는 그대로).
 * 메인과 기본 반찬이 둘 다 있을 때만 나눈다. 분류가 아직 없거나 메인을 못 찾으면 메뉴판 순서 그대로 둔다(basic 은 빈 목록).
 * 분류 전(null)인 메뉴는 가려지지 않게 메인 쪽에 둔다
 */
/** 식당 이름 → 그 식당 제밥이 (홈에서 곧 열 식당을 알릴 때, 룰렛에서 뽑혔을 때) */
export const CAFE_SIGNS: Record<string, JebapSign> = { '6호관': 'bldg6', '1호관': 'bldg1', 백두관: 'baekdu', 교수회관: 'faculty' };

/** 룰렛 칸에 크게 쓰는 식당 글자 (피그마 '룰렛 텍스트'): 6호관 → 6, 백두관 → 백, 교수회관 → 교. 언어를 바꿔도 아이콘처럼 그대로 둔다 */
export const cafeteriaMark = (name: string) => name.match(/^\d+/)?.[0] ?? name.slice(0, 1);

export function splitBasic(items: MenuItem[]): { main: MenuItem[]; basic: MenuItem[] } {
  const basic = items.filter((i) => i.basic === true);
  const main = items.filter((i) => i.basic !== true);
  return main.some((i) => i.basic === false) && basic.length ? { main, basic } : { main: items, basic: [] };
}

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

export interface Rating {
  vote?: 'good' | 'bad';
  reasons: string[];
  etc: string;
}

/** 보낸 평가: 고칠 때 앞 의견을 대신하려고 서버가 준 번호·수정 열쇠와, 다시 채워 보여 줄 내용 */
export interface SentRating {
  id: number;
  edit_key: string;
  ratings: Record<number, Rating>;
  wish: string;
  comment: string;
}

const RATED = 'jbob-rated';
const ratedKey = (id: CafeteriaId, meal: MealType) => `${kstDate()}|${id}|${meal}`;
// 예전 기록은 true 만 남아 있다 (번호·열쇠 없음)
type RatedStore = Record<string, SentRating | true>;

/** 오늘 그 끼니를 평가했는지 (S2-3 '평가 남김') */
export const isRated = (id: CafeteriaId, meal: MealType) => !!read<RatedStore>(RATED, {})[ratedKey(id, meal)];

/** 오늘 그 끼니에 보낸 평가 (고치기 화면을 채우고 앞 의견을 대신할 때) */
export function sentRating(id: CafeteriaId, meal: MealType): SentRating | undefined {
  const r = read<RatedStore>(RATED, {})[ratedKey(id, meal)];
  return r === true ? undefined : r;
}

export function markRated(id: CafeteriaId, meal: MealType, sent: SentRating) {
  // 오늘 것만 남긴다
  const today = kstDate();
  const kept = Object.fromEntries(Object.entries(read<RatedStore>(RATED, {})).filter(([k]) => k.startsWith(today)));
  write(RATED, { ...kept, [ratedKey(id, meal)]: sent });
}

const CHAT = 'jbob-chat';
export const CHAT_PER_DAY = 2;

/** 오늘 남은 질문 수. 서버가 알려준 remaining 을 기억해 둔다 */
export function chatRemaining(): number {
  const s = read<{ date: string; remaining: number } | null>(CHAT, null);
  return s?.date === kstDate() ? s.remaining : CHAT_PER_DAY;
}

export const saveChatRemaining = (remaining: number) => write(CHAT, { date: kstDate(), remaining });

