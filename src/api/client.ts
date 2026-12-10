// 화면은 이 파일의 `api`만 부른다.
// .env 에 VITE_API_BASE 를 넣으면 실제 백엔드로, 없으면 가짜 데이터(mock.ts)로 동작한다.

import { mockApi } from './mock';
import type {
  CafeteriaId,
  CafeteriaMenus,
  CafeteriasResponse,
  FeedbackType,
  ItemStatus,
  MealCode,
  MenusResponse,
} from './types';
import { loadSession } from '../owner/session';

const BASE = import.meta.env.VITE_API_BASE as string | undefined;
export const USING_MOCK = !BASE;

async function http<T>(path: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && init.body) headers.set('Content-Type', 'application/json');
  if (auth) {
    const s = loadSession();
    if (s) headers.set('Authorization', `Bearer ${s.token}`);
  }
  const res = await fetch(`${BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    let code = `HTTP_${res.status}`;
    try {
      const body = await res.json();
      code = body?.error?.code ?? code;
    } catch {
      /* 본문 없음 */
    }
    throw new Error(code);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const q = (o: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(o).filter(([, v]) => v) as [string, string][]).toString();
  return s ? `?${s}` : '';
};

/**
 * 실제 백엔드 호출.
 * - 학생용 GET 2개와 POST /feedback 은 노션 MCP 설계안에 적힌 주소다.
 * - /owner/** (식당용)는 노션에 아직 없어서 가정한 주소다. 백엔드 명세가 나오면 여기만 고치면 된다.
 */
const httpApi = {
  getCafeterias: () => http<CafeteriasResponse>('/cafeterias'),
  getMenus: (p: { cafeteriaId?: CafeteriaId; meal?: MealCode } = {}) =>
    p.cafeteriaId
      ? http<MenusResponse>(`/cafeterias/${p.cafeteriaId}/menus${q({ meal: p.meal })}`)
      : http<MenusResponse>(`/menus${q({ meal: p.meal })}`), // 가정: 전체 식당 조회 주소
  postFeedback: (body: { type: FeedbackType; cafeteria_id?: CafeteriaId; content: string }) =>
    http<{ id: string }>('/feedback', { method: 'POST', body: JSON.stringify({ ...body, confirmed: true }) }),

  // ---- 가정한 식당용 주소 ----
  login: (cafeteriaId: CafeteriaId, pin: string) =>
    http<{ token: string }>('/owner/login', { method: 'POST', body: JSON.stringify({ cafeteria_id: cafeteriaId, pin }) }),
  getOwnerToday: (id: CafeteriaId) => http<CafeteriaMenus>(`/owner/cafeterias/${id}/today`, {}, true),
  setItemStatus: (id: CafeteriaId, meal: MealCode, itemId: string, status: ItemStatus) =>
    http<CafeteriaMenus>(
      `/owner/cafeterias/${id}/meals/${meal}/items/${itemId}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true,
    ),
  setMealSoldOut: (id: CafeteriaId, meal: MealCode, soldOut: boolean) =>
    http<CafeteriaMenus>(
      `/owner/cafeterias/${id}/meals/${meal}/sold-out`,
      { method: 'POST', body: JSON.stringify({ sold_out: soldOut }) },
      true,
    ),
  saveTodayMenu: (
    id: CafeteriaId,
    meal: MealCode,
    body: { items: { id?: string; name: string; price: number | null }[]; photo?: File | null },
  ) => {
    const fd = new FormData();
    fd.append('items', JSON.stringify(body.items));
    if (body.photo) fd.append('photo', body.photo);
    return http<CafeteriaMenus>(`/owner/cafeterias/${id}/meals/${meal}/menu`, { method: 'PUT', body: fd }, true);
  },
  postNotice: (id: CafeteriaId, meal: MealCode, text: string) =>
    http<CafeteriaMenus>(
      `/owner/cafeterias/${id}/meals/${meal}/notices`,
      { method: 'POST', body: JSON.stringify({ text }) },
      true,
    ),
  deleteNotice: (id: CafeteriaId, meal: MealCode, noticeId: string) =>
    http<CafeteriaMenus>(`/owner/cafeterias/${id}/meals/${meal}/notices/${noticeId}`, { method: 'DELETE' }, true),
};

export const api: Omit<typeof mockApi, 'reset'> = USING_MOCK ? mockApi : httpApi;
export { mockApi };
