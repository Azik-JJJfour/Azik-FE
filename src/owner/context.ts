import type { Dispatch, SetStateAction } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { mealNow, statusAt } from '../api/status';
import { hhmmOf } from '../api/time';
import type { CafeteriaMenus, MealType, OwnerCafeteria, SoldOut } from '../api/types';
import type { TabDef } from '../components/ui';

export interface OwnerCtx {
  cafeteria: OwnerCafeteria;
  /** 오늘 내 식당 메뉴 (GET /api/menus?cafeteria_id=). 처음 불러오기 전에는 null */
  today: CafeteriaMenus | null;
  /** today 가 어느 날짜의 메뉴인지 ("2026-12-08") */
  date: string;
  reload: () => Promise<void>;
  setToday: Dispatch<SetStateAction<CafeteriaMenus | null>>;
  /** 실패한 요청을 넘기면 401은 로그아웃, 나머지는 문구를 돌려준다 */
  failMessage: (e: unknown) => string;
  logout: () => void;
}

export const useOwner = () => useOutletContext<OwnerCtx>();

export function ownerTabs(c: OwnerCafeteria): TabDef[] {
  return [
    // 교수회관(고정 메뉴)은 메뉴·사진을 올리지 않는다 (api-spec)
    ...(c.menu_fixed ? [] : [{ to: '/owner/menu', label: '오늘 메뉴', icon: 'tabMenu' } as TabDef]),
    { to: '/owner/soldout', label: '품절', icon: 'tabSoldout' },
    { to: '/owner/notice', label: '공지', icon: 'tabNotice' },
    { to: '/owner/feedback', label: '학생 의견', icon: 'tabFeedback' },
  ];
}

/** 앱을 열면 먼저 볼 화면. 배식 중이면 품절, 아니면 메뉴·사진을 올리는 오늘 메뉴 (교수회관은 늘 품절) */
export function ownerHome(c: OwnerCafeteria): string {
  return c.menu_fixed || statusAt(c) === 'open' ? '/owner/soldout' : '/owner/menu';
}

/** 지금 고른 끼니 (?meal=). 없으면 운영 시간으로 고른 지금 끼니 */
export function useMealParam(c: OwnerCafeteria): [MealType, (m: MealType) => void] {
  const [params, setParams] = useSearchParams();
  const q = params.get('meal') as MealType | null;
  const meal = q && c.meal_types.includes(q) ? q : mealNow(c);
  // 끼니만 바꾸고 다른 값(from 등)은 그대로 둔다
  return [
    meal,
    (m) =>
      setParams(
        (p) => {
          p.set('meal', m);
          return p;
        },
        { replace: true },
      ),
  ];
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

/**
 * 메뉴를 다시 올리면 품절 표시가 풀리는 메뉴 이름. 서버는 끼니·이름이 그대로인 메뉴의 품절을 남기므로
 * (api-spec PUT /api/owner/menus) 빼거나 이름을 고친 메뉴만 해당한다. 고정 메뉴의 품절은 늘 그대로
 */
export function lostSoldOuts(c: CafeteriaMenus | null, namesOf: (meal: MealType) => string[]): string[] {
  return c?.meals.flatMap((m) => m.items.filter((i) => i.sold_out && !i.fixed && !namesOf(m.meal_type).includes(i.name)).map((i) => i.name)) ?? [];
}

/** 오늘 가장 늦은 품절 시각 "12:31" */
export function lastChange(c: CafeteriaMenus | null): string {
  const ats = c?.meals.flatMap((m) => m.items.map((i) => i.sold_out?.at ?? '')).filter(Boolean) ?? [];
  return ats.length ? hhmmOf(ats.sort().at(-1)) : '';
}
