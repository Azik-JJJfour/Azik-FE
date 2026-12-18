// 화면은 이 파일의 `api`만 부른다.
// .env 에 VITE_API_BASE(예: http://localhost:8000)를 넣으면 실제 백엔드로, 없으면 더미 데이터(mock.ts)로 동작한다.
// 주소·모양은 Azik-BE docs/api-spec.md 를 따른다.

import { mockApi } from './mock';
import { ApiError } from './types';
import type {
  Cafeteria,
  ChatResult,
  DraftItem,
  DraftNote,
  FeedbackBody,
  FeedbackResult,
  LoginResult,
  MealType,
  MenusQuery,
  MenusResponse,
  Notice,
  OwnerFeedback,
  OwnerReport,
  OwnerRequestKind,
  SoldOutResult,
} from './types';
import { loadSession } from '../owner/session';
import { shrinkImage } from '../lib/image';
import { lang, type ForeignLang } from '../lib/i18n';

const BASE = import.meta.env.VITE_API_BASE as string | undefined;
export const USING_MOCK = !BASE;

async function http<T>(path: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (auth) {
    const s = loadSession();
    if (s) headers.set('Authorization', `Bearer ${s.token}`);
  }
  const res = await fetch(`${BASE}/api${path}`, { ...init, headers });
  if (!res.ok) {
    // FastAPI 에러: { detail: "문구" }, 입력 검사 실패(422)는 { detail: [{ msg, ... }] }
    const body = await res.json().catch(() => null);
    const d = body?.detail;
    const msg = typeof d === 'string' ? d : Array.isArray(d) ? d.map((e) => e.msg).join(', ') : `HTTP ${res.status}`;
    throw new ApiError(res.status, msg, body);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

const q = (o: object) => {
  const s = new URLSearchParams(
    Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)]),
  ).toString();
  return s ? `?${s}` : '';
};

/** 챗봇 횟수를 세는 브라우저 번호. 처음 한 번 만들어 저장해 둔다 */
function clientId(): string {
  const KEY = 'jbob-client-id';
  let id = localStorage.getItem(KEY);
  if (!id) {
    // ponytail: randomUUID 는 https·localhost 에서만 된다. http 로 폰 테스트하면 여기서 멈춤 → 그때 대체 생성기 추가
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

const httpApi = {
  // ---- 학생 (로그인 없음) ----
  /** lang 을 주면 식당 이름·위치·안내에 번역(*_tr)이 붙는다 */
  getCafeterias: (lang?: ForeignLang) => http<Cafeteria[]>(`/cafeterias${q({ lang })}`),
  /** 식당용 오늘 운영 화면도 이걸 쓴다: getMenus({ cafeteria_id: 내 식당 }) */
  getMenus: (p: MenusQuery = {}) => http<MenusResponse>(`/menus${q(p)}`),
  /** 이 기기가 푸시 알림 받을 식당 (#253). 빈 목록이면 끈다 */
  subscribePush: (token: string, cafeteria_ids: number[]) => http<void>('/push', json('PUT', { token, cafeteria_ids })),
  postFeedback: (body: FeedbackBody) => http<FeedbackResult>('/feedbacks', json('POST', { ...body, source: 'web' })),
  /** turnstile_token: 서버가 403 으로 봇 확인을 요구했을 때만 넣는다 (lib/turnstile.ts) */
  // 다른 언어 화면이면 그 언어로 답해 달라고 lang 을 같이 보낸다
  chat: (message: string, turnstile_token?: string) => {
    const l = lang();
    return http<ChatResult>('/chat', {
      ...json('POST', { message, turnstile_token, ...(l !== 'ko' && { lang: l }) }),
      headers: { 'X-Client-Id': clientId() },
    });
  },

  // ---- 식당 (로그인 필요) ----
  /** 로그인 화면에 보여줄 식당 이름 (로그인 없이) */
  getOwnerCafeteriaName: (slug: string) => http<{ name: string }>(`/owner/cafeterias/${encodeURIComponent(slug)}`),
  login: (slug: string, pin: string) => http<LoginResult>('/owner/login', json('POST', { slug, pin })),
  changePin: (current_pin: string, new_pin: string) => http<void>('/owner/pin', json('PUT', { current_pin, new_pin }), true),
  /** 메뉴판 사진(여러 장 가능)이나 글을 읽어 초안을 받는다 */
  parseMenus: async (src: { images: File[] } | { text: string }) => {
    const fd = new FormData();
    // 메뉴판 글씨가 뭉개지지 않게 배식 사진보다 크게 둔다
    if ('images' in src) (await Promise.all(src.images.map((f) => shrinkImage(f, 2400, 0.9)))).forEach((f) => fd.append('image', f));
    else fd.append('text', src.text);
    return http<{ items: DraftItem[]; notes: DraftNote[] }>('/owner/menus/parse', { method: 'POST', body: fd }, true);
  },
  /** dates: 메뉴를 전부 뺀 날도 비울 수 있게, 바꿀 날짜를 같이 보낸다 */
  // notes 를 안 보내면 그 날짜의 안내 문구는 그대로 남는다
  saveMenus: (items: DraftItem[], dates: string[], notes?: DraftNote[]) =>
    http<{ dates: string[] }>('/owner/menus', json('PUT', { items, dates, notes }), true),
  uploadPhoto: async (meal_type: MealType, image: File) => {
    const fd = new FormData();
    fd.append('meal_type', meal_type);
    fd.append('image', await shrinkImage(image, 1600, 0.82));
    return http<{ id: number; meal_type: MealType; photo_url: string }>('/owner/photos', { method: 'POST', body: fd }, true);
  },
  /** 같은 끼니 사진 중 학생 화면 맨 앞에 보일 사진 */
  setMainPhoto: (id: number) => http<void>(`/owner/photos/${id}/main`, { method: 'PUT' }, true),
  deletePhoto: (id: number) => http<void>(`/owner/photos/${id}`, { method: 'DELETE' }, true),
  setSoldOut: (menuItemId: number, substitute?: string | null) =>
    http<SoldOutResult>(`/owner/sold-outs/${menuItemId}`, json('PUT', { substitute: substitute || null }), true),
  clearSoldOut: (menuItemId: number) =>
    http<void>(`/owner/sold-outs/${menuItemId}`, { method: 'DELETE' }, true),
  /** 끼니 전체에 알리는 긴급공지. 날짜는 서버가 오늘로 넣는다 */
  postNotice: (meal_type: MealType, content: string) =>
    http<Notice & { meal_type: MealType }>('/owner/notices', json('POST', { meal_type, content }), true),
  deleteNotice: (id: number) => http<void>(`/owner/notices/${id}`, { method: 'DELETE' }, true),
  /** days: 오늘을 포함해 며칠 치 (1~7, 생략하면 오늘만) */
  getOwnerFeedbacks: (days?: number) => http<OwnerFeedback[]>(`/owner/feedbacks${days ? `?days=${days}` : ''}`, {}, true),
  /** 학생이 그 기간에 쓴 의견 (리포트 보관함의 하루 리포트). 서버 GET /api/owner/feedbacks?from=&to= */
  getOwnerFeedbacksBetween: (from: string, to: string) => http<OwnerFeedback[]>(`/owner/feedbacks${q({ from, to })}`, {}, true),
  /** 리포트 보관함: 반영된 의견이 있는 날짜·끼니 (최근 60일, 최신부터) */
  getOwnerReports: () => http<OwnerReport[]>('/owner/reports', {}, true),
  /** 이 기기에서 내 식당 알림 켜기·끄기 (#253) */
  setOwnerPush: (token: string, on: boolean) => http<void>('/owner/push', json('PUT', { token, on }), true),
    /** JBOB 팀에 오류·기능 요청 보내기. 디스코드와 시트 '식당서비스의견' 탭으로 간다 */
  sendOwnerRequest: (kind: OwnerRequestKind, content: string) =>
    http<{ id: number; status: 'open' }>('/owner/requests', json('POST', { kind, content }), true),
};

export const api: Omit<typeof mockApi, 'reset'> = USING_MOCK ? mockApi : httpApi;
export { mockApi };
