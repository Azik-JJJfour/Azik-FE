import type { Cafeteria, CafeteriaStatus, Meal, MealType } from './types';
import { MEAL_LABEL } from './types';
import { hhmmOf, isoWeekday, kstDate, kstHHMM, now, toMin } from './time';
import { euroRo } from '../lib/josa';

/**
 * 지금 시각 기준 식당 상태: 오늘이 운영 요일이고 마감(close_time) 전이면 'open'.
 * ponytail: 백엔드에 여는 시각이 없어서 '준비 중'은 못 가린다. 필요하면 백엔드에 open_time 을 추가
 */
export function statusAt(c: Cafeteria, d: Date = now()): CafeteriaStatus {
  return c.open_weekdays.includes(isoWeekday(kstDate(d))) && toMin(kstHHMM(d)) < toMin(c.close_time) ? 'open' : 'closed';
}

/** 상태 한 줄: "19:00까지" / "운영 종료" / "오늘 휴무" */
export function statusText(c: Cafeteria, d: Date = now()): string {
  if (!c.open_weekdays.includes(isoWeekday(kstDate(d)))) return '오늘 휴무';
  return statusAt(c, d) === 'open' ? `${c.close_time}까지` : '운영 종료';
}

/**
 * 지금 시각에 맞는 끼니. 백엔드에 끼니별 시간이 없어서 시각으로 어림한다
 * (10시 전 아침, 15시 전 점심, 그 뒤 저녁). 그 끼니가 없는 식당이면 첫 끼니.
 */
export function mealNow(types: MealType[], d: Date = now()): MealType {
  const t = toMin(kstHHMM(d));
  const want: MealType[] = t < toMin('10:00') ? ['breakfast', 'simple'] : t < toMin('15:00') ? ['lunch'] : ['dinner'];
  return want.find((m) => types.includes(m)) ?? types[0];
}

/** 상단 바에 쓰는 때 이름: "아침" / "점심" / "저녁" */
export function partOfDay(d: Date = now()): string {
  const t = toMin(kstHHMM(d));
  return t < toMin('10:00') ? '아침' : t < toMin('15:00') ? '점심' : '저녁';
}

export const mealLabel = (m: MealType) => MEAL_LABEL[m];

/** 긴급공지 문구. api-spec: 공지는 화면이 sold_out 으로 만든다. 대체 메뉴가 없으면 "떡갈비 품절"만 */
export function noticeText(name: string, substitute: string | null): string {
  return substitute ? `${name} 품절, ${euroRo(substitute)} 대체해요` : `${name} 품절`;
}

/** 끼니의 품절 메뉴를 시각 순 공지로 */
export function noticesOf(meal: Meal | undefined): { id: number; time: string; text: string }[] {
  if (!meal) return [];
  return meal.items
    .filter((i) => i.sold_out)
    .sort((a, b) => a.sold_out!.at.localeCompare(b.sold_out!.at))
    .map((i) => ({ id: i.id, time: hhmmOf(i.sold_out!.at), text: noticeText(i.name, i.sold_out!.substitute) }));
}
