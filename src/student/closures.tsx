import { CLOSURES, type Closure } from '../api/closures';
import { kstDate } from '../api/time';
import type { Cafeteria } from '../api/types';
import { t } from '../lib/i18n';
import { ClosedArt } from './BannerArt';
import type { Banner } from './HomeBanners';

export interface ActiveClosure extends Omit<Closure, 'sub'> {
  /** 아직 안 지난 첫 휴무일 */
  next: string;
  sub: string;
}

/** 오늘 보여 줄 휴무 안내 (다음 휴무일이 빠른 순) */
export function activeClosures(today = kstDate()): ActiveClosure[] {
  return CLOSURES.flatMap((c) => {
    const next = c.days.find((d) => d >= today);
    if (!next) return [];
    const sub = c.sub.find((s) => !s.until || today <= s.until)?.text ?? '';
    return [{ ...c, next, sub }];
  }).sort((a, b) => a.next.localeCompare(b.next));
}

/** 식당 휴무 배너. to 로 그 식당을 열고, 식당 목록이 아직 없으면 휴무 배너를 내지 않는다 */
export function closureBanners(cafeterias: Cafeteria[] | undefined, to: (id: Cafeteria['id']) => string, replace = false): Banner[] {
  return activeClosures().flatMap((c) => {
    const cafe = cafeterias?.find((x) => x.name === c.cafeteria);
    if (!cafe) return [];
    return [{ to: to(cafe.id), title: t(c.title), sub: t(c.sub), tone: c.tone, art: <ClosedArt date={c.next} sign={c.sign} />, fill: true, replace }];
  });
}
