// Azik-BE docs/api-spec.md 의 요청·응답 모양을 그대로 따른다. 백엔드·웹·MCP가 같이 쓰는 값.
// *_tr 칸은 lang 을 주고 부를 때만 오는 AI 번역 (없으면 null 이라 원문을 보여준다)

import { lang, t, type ForeignLang } from '../lib/i18n';

export type CafeteriaId = number;
export type MealType = 'simple' | 'breakfast' | 'lunch' | 'lunch2' | 'dinner';
export type CafeteriaStatus = 'open' | 'closed';

export const MEAL_LABEL: Record<MealType, string> = {
  simple: '간편식',
  breakfast: '조식',
  lunch: '중식',
  lunch2: '중식-일품', // 점심이 정식·일품 둘인 백두관만
  dinner: '석식',
};

/** 끼니 이름. 점심이 정식·일품 둘인 식당(백두관, lunch2가 있음)은 lunch를 '중식-정식'으로 부른다 */
export const mealName = (meal: MealType, mealTypes?: readonly MealType[]): string =>
  t(meal === 'lunch' && mealTypes?.includes('lunch2') ? '중식-정식' : MEAL_LABEL[meal]);

/** 학생 화면에 보이는 끼니 이름: 아침, 점심, 저녁 (간편식과 일품은 그대로, 점심이 둘인 백두관은 정식과 일품).
 * 식당에 가는 평가 글과 식당 화면은 mealName(조식, 중식)을 그대로 쓴다. 식당 보고서가 그 이름으로 글을 묶는다.
 * 다른 언어는 Breakfast, Lunch, Dinner (mealName 번역) */
const MEAL_WORD: Record<MealType, string> = { simple: '간편식', breakfast: '아침', lunch: '점심', lunch2: '일품', dinner: '저녁' };
export const mealWord = (meal: MealType, mealTypes?: readonly MealType[]): string =>
  lang() !== 'ko' ? mealName(meal, mealTypes) : meal === 'lunch' && mealTypes?.includes('lunch2') ? '정식' : MEAL_WORD[meal];

/** 끼니별 운영 시간·가격. 요일마다 시간이 다르면 같은 끼니가 여러 줄 (6호관 중식: 평일 ~13:30, 주말 ~13:00) */
export interface MealHour {
  meal_type: MealType;
  weekdays: number[]; // 1=월 … 7=일. 없는 요일은 그 끼니를 하지 않는다
  open: string; // "11:40"
  close: string; // "13:30"
  price_label: string | null; // "6,000원"
  note?: string | null; // 시간 옆 안내 "식권 14:00 마감". 예전 서버는 이 칸이 없다
  price_label_tr?: string | null;
  note_tr?: string | null;
}

/** GET /api/cafeterias 의 한 줄 */
export interface Cafeteria {
  id: CafeteriaId;
  name: string;
  menu_fixed: boolean;
  meal_types: MealType[];
  close_time: string; // "15:00"
  open_weekdays: number[]; // 1=월 … 7=일
  location: string | null; // "학생생활관 6호관 F동 지하 1층"
  info?: string[]; // 이용 안내 줄들 (결제 방법, 외부인 이용, 문의처). 예전 서버는 이 칸이 없다
  directions?: string | null; // 찾아오는 길 "GS25 편의점 안쪽" (명사형). 예전 서버는 이 칸이 없다
  meal_hours: MealHour[];
  name_tr?: string | null;
  location_tr?: string | null;
  directions_tr?: string | null;
  info_tr?: string[] | null;
}

/** 로그인 응답에 들어 있는 내 식당 (open_weekdays 없음) */
export type OwnerCafeteria = Omit<Cafeteria, 'open_weekdays'>;

export interface SoldOut {
  at: string; // ISO 8601 (+09:00)
  substitute: string | null;
  substitute_tr?: string | null;
}

export interface MenuItem {
  id: number;
  name: string;
  corner: string | null; // 교수회관 코너 "돌담 밥상" / "돌담 국수". 다른 식당은 null
  fixed: boolean; // 날짜와 상관없이 매일 나오는 고정 메뉴
  sold_out: SoldOut | null;
  name_tr?: string | null;
  name_roman?: string | null; // 한국어 소리대로 로마자 (김말이 → Gimmari)
  basic?: boolean | null; // 밥·김치·곁들이 국 같은 기본 반찬이면 true, 메인이면 false, 아직 모르면 null (Azik-BE#87, AI가 정한다)
  description?: string | null; // 어떤 음식인지 한 문장 (번역할 때만)
  corner_tr?: string | null;
}

/** 식당이 그 끼니 전체에 직접 쓴 긴급공지 ("30분 일찍 마감합니다"). 그날 올린 것만 온다 */
export interface Notice {
  id: number;
  at: string; // ISO 8601 (+09:00)
  content: string; // 1~100자
  content_tr?: string | null;
}

/** 배식 사진 한 장. 목록은 대표 사진이 맨 앞이다 */
export interface Photo {
  id: number;
  url: string;
  at: string; // 올린 시각 ISO 8601 (+09:00)
}

export interface Meal {
  meal_type: MealType;
  note: string | null; // 식당이 적은 안내 "50개 한정", "미운영". 메뉴 없이 안내만 있을 수도 있다
  notices: Notice[]; // 올린 순서대로. 메뉴 없이 공지만 있을 수도 있다
  photo_url: string | null; // 대표 사진 (photos 의 첫 장)
  photo_uploaded_at: string | null;
  photos?: Photo[]; // 대표 사진이 맨 앞. 예전 서버는 이 칸이 없다
  items: MenuItem[];
  note_tr?: string | null;
}

export interface CafeteriaMenus {
  id: CafeteriaId;
  name: string;
  name_tr?: string | null;
  meals: Meal[];
}

/** GET /api/menus 응답 */
export interface MenusResponse {
  days: { date: string; cafeterias: CafeteriaMenus[] }[];
}

/** GET /api/menus 쿼리. date 하나, 또는 from+to(최대 14일). 둘 다 없으면 오늘 */
export interface MenusQuery {
  date?: string;
  from?: string;
  to?: string;
  cafeteria_id?: CafeteriaId;
  meal_type?: MealType;
  lang?: ForeignLang;
}

export type FeedbackKind = 'cafeteria' | 'service';

/** POST /api/feedbacks 본문. source 는 client 가 'web' 으로 채운다 */
export interface FeedbackBody {
  kind: FeedbackKind;
  cafeteria_id?: CafeteriaId; // kind=cafeteria 일 때 필수
  meal_type?: MealType;
  content: string; // 1~1000자
  /** 고친 평가면 앞 의견 번호와 그때 받은 수정 열쇠. 열쇠가 맞을 때만 서버가 앞 의견을 내린다 */
  replaces?: { id: number; edit_key: string };
}

export interface FeedbackResult {
  id: number;
  status: 'pending';
  edit_key: string;
}

export interface ChatResult {
  reply: string;
  remaining: number;
}

export interface LoginResult {
  token: string;
  cafeteria: OwnerCafeteria;
}

/** 메뉴 초안(parse 응답)과 메뉴 저장(PUT /api/owner/menus) 공통 */
export interface DraftItem {
  date: string;
  meal_type: MealType;
  name: string;
}

/** 끼니별 안내 문구 (parse 응답·메뉴 저장 공통) */
export interface DraftNote {
  date: string;
  meal_type: MealType;
  note: string;
}

export interface SoldOutResult {
  menu_item_id: number;
  at: string;
  substitute: string | null;
}

/** 식당이 JBOB 팀에 보내는 요청 종류 (POST /api/owner/requests) */
export type OwnerRequestKind = 'bug' | 'feature' | 'etc';

export interface OwnerFeedback {
  id: number;
  meal_type: MealType | null;
  content: string;
  created_at: string;
  shown_at?: string; // 식당이 처음 본 시각. 이 날짜로 '오늘' 치를 가려낸다 (예전 서버는 없음)
}

/** 리포트 보관함 한 줄: 반영된 의견이 있는 날짜·끼니 (GET /api/owner/reports) */
export interface OwnerReport {
  date: string;
  meal_type: MealType;
  count: number;
}

/** 서버가 2xx 가 아닌 응답을 주면 던진다. message 는 서버의 detail 문구 */
export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}
