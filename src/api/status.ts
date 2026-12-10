import type { CafeteriaMenus, CafeteriaStatus, Meal } from './types';
import { kstHHMM, toMin } from './time';

/** 지금 시각 기준 식당 상태와 현재(또는 다음) 끼니 */
export function statusAt(c: CafeteriaMenus, hhmm = kstHHMM()): { status: CafeteriaStatus; meal: Meal | null } {
  const t = toMin(hhmm);
  const sorted = [...c.meals].sort((a, b) => toMin(a.open_at) - toMin(b.open_at));
  const open = sorted.find((m) => toMin(m.open_at) <= t && t < toMin(m.close_at));
  if (open) return { status: 'open', meal: open };
  const next = sorted.find((m) => t < toMin(m.open_at));
  if (next) return { status: 'preparing', meal: next };
  return { status: 'closed', meal: sorted[sorted.length - 1] ?? null };
}

