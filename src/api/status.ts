import type { Cafeteria, CafeteriaStatus } from './types';
import { isoWeekday, kstDate, kstHHMM, now, toMin } from './time';

/**
 * 지금 시각 기준 식당 상태: 오늘이 운영 요일이고 마감(close_time) 전이면 'open'.
 * ponytail: 백엔드에 여는 시각이 없어서 '준비 중'은 못 가린다. 필요하면 백엔드에 open_time 을 추가
 */
export function statusAt(c: Cafeteria, d: Date = now()): CafeteriaStatus {
  return c.open_weekdays.includes(isoWeekday(kstDate(d))) && toMin(kstHHMM(d)) < toMin(c.close_time) ? 'open' : 'closed';
}
