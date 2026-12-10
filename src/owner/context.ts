import type { Dispatch, SetStateAction } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { mealNow } from '../api/status';
import { hhmmOf, kstHHMM, toMin } from '../api/time';
import type { CafeteriaMenus, MealType, OwnerCafeteria, SoldOut } from '../api/types';
import type { TabDef } from '../components/ui';

export interface OwnerCtx {
  cafeteria: OwnerCafeteria;
  /** 오늘 내 식당 메뉴 (GET /api/menus?cafeteria_id=). 처음 불러오기 전에는 null */
  today: CafeteriaMenus | null;
  reload: () => Promise<void>;
  setToday: Dispatch<SetStateAction<CafeteriaMenus | null>>;
  /** 실패한 요청을 넘기면 401은 로그아웃, 나머지는 문구를 돌려준다 */
  failMessage: (e: unknown) => string;
  logout: () => void;
}

export const useOwner = () => useOutletContext<OwnerCtx>();

export function ownerTabs(c: OwnerCafeteria): TabDef[] {
  return [
    { to: '/owner/soldout', label: '품절', icon: 'tabSoldout' },
    // 교수회관(고정 메뉴)은 메뉴·사진을 올리지 않는다 (api-spec)
    ...(c.menu_fixed ? [] : [{ to: '/owner/menu', label: '오늘 메뉴', icon: 'tabMenu' } as TabDef]),
    { to: '/owner/notice', label: '공지', icon: 'tabNotice' },
    { to: '/owner/feedback', label: '학생 의견', icon: 'tabFeedback' },
  ];
}

/** 지금 고른 끼니 (?meal=). 없으면 지금 시각에 맞는 끼니 */
export function useMealParam(types: MealType[]): [MealType, (m: MealType) => void] {
  const [params, setParams] = useSearchParams();
  const q = params.get('meal') as MealType | null;
  const meal = q && types.includes(q) ? q : mealNow(types);
  return [meal, (m) => setParams({ meal: m }, { replace: true })];
}

/** 식당 화면용 운영 상태 (로그인 응답에는 운영 요일이 없어서 마감 시각만 본다) */
export function ownerStatus(c: OwnerCafeteria): { open: boolean; text: string } {
  const open = toMin(kstHHMM()) < toMin(c.close_time);
  return { open, text: open ? `운영 중 · ${c.close_time}까지` : '운영 종료' };
}

/** 메뉴 하나의 품절 상태만 바꾼 새 오늘 데이터 */
export function withSoldOut(c: CafeteriaMenus, itemId: number, soldOut: SoldOut | null): CafeteriaMenus {
  return {
    ...c,
    meals: c.meals.map((m) => ({
      ...m,
      items: m.items.map((i) => (i.id === itemId ? { ...i, sold_out: soldOut } : i)),
    })),
  };
}

/** 오늘 가장 늦은 품절 시각 "12:31" */
export function lastChange(c: CafeteriaMenus | null): string {
  const ats = c?.meals.flatMap((m) => m.items.map((i) => i.sold_out?.at ?? '')).filter(Boolean) ?? [];
  return ats.length ? hhmmOf(ats.sort().at(-1)) : '';
}
