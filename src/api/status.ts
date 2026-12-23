import type { Cafeteria, CafeteriaMenus, CafeteriaStatus, Meal, MealHour, MealType, MenuItem } from './types';
import { mealName, mealWord } from './types';
import { closedOn } from './closures';
import { addDays, dateLabel, hhmmOf, isoWeekday, kstDate, kstHHMM, now, toMin } from './time';
import { euroRo } from '../lib/josa';
import { lang, t, t as translate, tr, WEEKDAY_NAMES } from '../lib/i18n';

/** 운영 시간 계산에 필요한 식당 정보 (학생 목록·식당 로그인 응답 공통) */
type Hours = Pick<Cafeteria, 'name' | 'meal_types' | 'meal_hours' | 'close_time'>;

export type MealState = 'open' | 'upcoming' | 'closed' | 'off';

/**
 * 1호관처럼 메뉴가 바뀌는 식당은 매일 똑같이 나오는 일반 메뉴(fixed)를 빼고 정식만 쓴다 (팀 결정, 학생·식당 화면 모두).
 * 교수회관은 메뉴 전체가 고정이라 그대로 둔다
 */
export const dailyOnly = (c: CafeteriaMenus, menuFixed: boolean): CafeteriaMenus =>
  menuFixed ? c : { ...c, meals: c.meals.map((m) => ({ ...m, items: m.items.filter((i) => !i.fixed) })) };

const ORDER: MealType[] = ['simple', 'breakfast', 'lunch', 'lunch2', 'dinner'];

/** 그날 그 끼니의 운영 시간 (요일이 맞는 줄). 그 요일에 안 하거나 휴무 안내(closures.ts)로 쉬는 날이면 undefined */
export function hoursOf(c: Hours, meal: MealType, date: string = kstDate()): MealHour | undefined {
  if (closedOn(c.name, date)) return undefined;
  const wd = isoWeekday(date);
  return c.meal_hours?.find((h) => h.meal_type === meal && h.weekdays.includes(wd));
}

/** "11:40~13:30", 안내가 있으면 "11:00~14:30 · 식권 14:00 마감" */
export const hoursText = (h: MealHour | undefined, withNote = true) =>
  h ? `${h.open}~${h.close}${withNote && h.note ? ` (${tr(h.note, h.note_tr)})` : ''}` : '';

/** 요일 목록을 말로: 매일 · 평일 · 주말 · 월~토 · 월, 수, 금 (1=월 … 7=일) */
export function weekdaysText(days: number[]): string {
  const key = [...days].sort((a, b) => a - b).join('');
  const named: Record<string, string> = { '1234567': '매일', '12345': '평일', '67': '주말' };
  if (named[key]) return t(named[key]);
  const list = [...key].map(Number);
  const name = (d: number) => WEEKDAY_NAMES[lang()][d % 7];
  const run = list.length > 2 && list.every((d, i) => !i || d === list[i - 1] + 1);
  return run ? `${name(list[0])}~${name(list.at(-1)!)}` : list.map(name).join(', ');
}

/**
 * 쉬는 날 안내 아래 한 줄: 지금 시간대에 맞는 끼니가 언제 하는지 ('평일 점심 10:30~15:00').
 * 끼니가 여럿이면 아직 끝나지 않은 시간대의 첫 끼니, 다 지났으면 하루의 첫 끼니.
 * 휴무 안내로 쉬는 날이면 평소 시간 대신 다시 여는 날 ('12/28 (월) 오픈')
 */
export function closedHoursText(c: Hours, d: Date = now()): string | null {
  if (closedOn(c.name, kstDate(d))) return nextDayOpenText(c, kstDate(d), '') || null;
  const list = ORDER.filter((m) => c.meal_types.includes(m)).flatMap((m) => (c.meal_hours ?? []).filter((h) => h.meal_type === m));
  const time = toMin(kstHHMM(d));
  const h = [...list].sort((a, b) => toMin(a.open) - toMin(b.open)).find((x) => toMin(x.close) > time) ?? list[0];
  return h ? `${weekdaysText(h.weekdays)} ${mealWord(h.meal_type, c.meal_types)} ${h.open}~${h.close}` : null;
}

/** 지금 그 끼니가 운영 중 · 운영 전 · 끝남 · 오늘 안 함 */
export function mealState(c: Hours, meal: MealType, d: Date = now()): MealState {
  const h = hoursOf(c, meal, kstDate(d));
  if (!h) return 'off';
  const t = toMin(kstHHMM(d));
  return t < toMin(h.open) ? 'upcoming' : t < toMin(h.close) ? 'open' : 'closed';
}

/** 오늘 하는 끼니를 순서대로 */
const todaysMeals = (c: Hours, d: Date) => ORDER.filter((m) => c.meal_types.includes(m) && mealState(c, m, d) !== 'off');

/** 지금 볼 끼니: 운영 중 → 다음에 여는 끼니 → 오늘 마지막 끼니 (오늘 쉬면 첫 끼니) */
export function mealNow(c: Hours, d: Date = now()): MealType {
  const today = todaysMeals(c, d);
  return (
    today.find((m) => mealState(c, m, d) === 'open') ??
    today.find((m) => mealState(c, m, d) === 'upcoming') ??
    today.at(-1) ??
    c.meal_types[0]
  );
}

/** 지금 어느 끼니든 운영 중이면 'open' */
export function statusAt(c: Hours, d: Date = now()): CafeteriaStatus {
  return todaysMeals(c, d).some((m) => mealState(c, m, d) === 'open') ? 'open' : 'closed';
}

/** 상태 한 줄: "점심 13:30까지" / "저녁 17:00부터" / "운영 종료" / "오늘 휴무" */
export function statusText(c: Hours, d: Date = now()): string {
  const today = todaysMeals(c, d);
  if (!today.length) return t('오늘 휴무');
  const open = today.find((m) => mealState(c, m, d) === 'open');
  if (open) return t('{meal} {time}까지', { meal: mealWord(open, c.meal_types), time: hoursOf(c, open, kstDate(d))!.close });
  const next = today.find((m) => mealState(c, m, d) === 'upcoming');
  if (next) return t('{meal} {time}부터', { meal: mealWord(next, c.meal_types), time: hoursOf(c, next, kstDate(d))!.open });
  return t('운영 종료');
}

/**
 * 운영 중이 아닐 때 언제 여는지: "저녁 17:00 오픈" / 오늘 끝났거나 쉬면 다음에 여는 날 "내일 07:30 오픈" · "월요일 11:00 오픈" (홈 카드 사진 위에).
 * 휴무 안내로 쉬면 요일만으로는 이번 주인지 알 수 없어서 시각 없이 날짜만 "12/28 (월) 오픈"
 */
export function nextOpenText(c: Hours, d: Date = now()): string {
  const today = todaysMeals(c, d);
  if (!today.length) return nextDayOpenText(c, kstDate(d));
  const next = today.find((m) => mealState(c, m, d) === 'upcoming');
  return next ? t('{meal} {time} 오픈', { meal: mealWord(next, c.meal_types), time: hoursOf(c, next, kstDate(d))!.open }) : nextDayOpenText(c, kstDate(d), t('오늘 운영 종료'));
}

/**
 * 오늘 끝났거나 쉬는 식당이 다음에 여는 날의 첫 끼니: "내일 07:30 오픈" / "월요일 11:00 오픈" / 휴무 안내로 쉬었으면 "12/28 (월) 오픈".
 * 2주 안에 없으면 fallback
 */
function nextDayOpenText(c: Hours, today: string, fallback = t('오늘은 쉬어요')): string {
  for (let n = 1; n <= 14; n++) {
    const date = addDays(today, n);
    const first = ORDER.find((m) => c.meal_types.includes(m) && hoursOf(c, m, date));
    if (!first) continue;
    const name = WEEKDAY_NAMES[lang()][isoWeekday(date) % 7];
    const closure = Array.from({ length: n }, (_, i) => addDays(today, i)).some((x) => closedOn(c.name, x));
    if (closure) return t('{day} 오픈', { day: dateLabel(date) });
    const day = n === 1 ? t('내일') : n > 7 ? dateLabel(date) : lang() === 'ko' ? `${name}요일` : name;
    return t('{day} {time} 오픈', { day, time: hoursOf(c, first, date)!.open });
  }
  return fallback;
}

/** 홈에서 식당 순서: 운영 중 → 곧 여는 곳(이른 순) → 오늘 끝났거나 쉬는 곳 */
export function openOrder(c: Hours, d: Date = now()): string {
  if (statusAt(c, d) === 'open') return '0';
  const next = todaysMeals(c, d).find((m) => mealState(c, m, d) === 'upcoming');
  return next ? `1 ${hoursOf(c, next, kstDate(d))!.open}` : '2';
}

/** 끼니 하나의 상태 한 줄: "운영 중 11:40~13:30" / "운영 전 11:40~13:30" / "운영 종료 11:40~13:30" / "오늘은 안 해요" */
export function mealStatusText(c: Hours, meal: MealType, d: Date = now()): { open: boolean; text: string } {
  const st = mealState(c, meal, d);
  const h = hoursText(hoursOf(c, meal, kstDate(d)));
  if (st === 'off') return { open: false, text: t('오늘은 안 해요') };
  return { open: st === 'open', text: `${t(st === 'open' ? '운영 중' : st === 'upcoming' ? '운영 전' : '운영 종료')} ${h}` };
}

/** 상단 바에 쓰는 때 이름: "아침" / "점심" / "저녁" */
export function partOfDay(d: Date = now()): string {
  const t = toMin(kstHHMM(d));
  return translate(t < toMin('10:00') ? '아침' : t < toMin('15:00') ? '점심' : '저녁');
}

export const mealLabel = (m: MealType, mealTypes?: readonly MealType[]) => mealName(m, mealTypes);

/** 품절 공지 문구. api-spec: 품절 공지는 화면이 sold_out 으로 만든다. 대체 메뉴가 없으면 "떡갈비 품절"만 */
export function noticeText(name: string, substitute: string | null): string {
  if (lang() === 'ko') return substitute ? `${name} 품절, ${euroRo(substitute)} 대체해요` : `${name} 품절`;
  return substitute ? t('{name} 품절, {sub} 대체해요', { name, sub: substitute }) : t('{name} 품절', { name });
}

/** 학생에게 보여줄 긴급공지를 시각 순으로: 식당이 끼니 전체에 쓴 공지 + 품절(대체 메뉴) */
export function noticesOf(meal: Meal | undefined): { key: string; time: string; text: string }[] {
  if (!meal) return [];
  return [
    ...meal.notices.map((n) => ({ key: `n${n.id}`, at: n.at, text: tr(n.content, n.content_tr) })),
    ...meal.items
      .filter((i) => i.sold_out)
      .map((i) => ({
        key: `s${i.id}`,
        at: i.sold_out!.at,
        text: noticeText(tr(i.name, i.name_tr), i.sold_out!.substitute && tr(i.sold_out!.substitute, i.sold_out!.substitute_tr)),
      })),
  ]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((n) => ({ key: n.key, time: hhmmOf(n.at), text: n.text }));
}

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
