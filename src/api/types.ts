// 노션 "MCP 설계안 > 공통규칙"의 코드값을 그대로 따른다. 백엔드·웹·MCP가 같이 쓰는 값.

export type CafeteriaId = 'faculty_hall' | 'bldg6' | 'bldg1';
export type MealCode = 'breakfast_simple' | 'breakfast' | 'lunch' | 'dinner';
export type ItemStatus = 'on_sale' | 'sold_out';
export type CafeteriaStatus = 'open' | 'preparing' | 'closed';

export const MEAL_LABEL: Record<MealCode, string> = {
  breakfast_simple: '간편식',
  breakfast: '조식',
  lunch: '중식',
  dinner: '석식',
};

export interface Notice {
  id: string;
  text: string;
  updated_at: string; // ISO 8601 (+09:00)
}

export interface MenuItem {
  id: string;
  name: string;
  price: number | null;
  status: ItemStatus;
  tags: string[];
  /** 교수회관처럼 코너(돌담 밥상, 돌담 국수)로 나뉘는 식당용. 노션 명세에는 없는 필드라 백엔드와 합의 필요 */
  group?: string;
}

export interface Meal {
  meal: MealCode;
  /** 운영 시간. 노션 명세에는 없는 필드라 백엔드와 합의 필요 */
  open_at: string; // "11:40"
  close_at: string; // "13:30"
  items: MenuItem[];
  photo_url: string | null;
  photo_uploaded_at?: string | null;
  notices: Notice[];
  price_label?: string | null; // "6,000원", "8,000원 (구성원 7,000원)"
}

export interface CafeteriaMenus {
  id: CafeteriaId;
  name: string;
  location: string;
  status: CafeteriaStatus;
  meals: Meal[];
  last_updated: string | null;
}

/** GET /cafeterias/{id}/menus 응답 (노션 M2.get_menu) */
export interface MenusResponse {
  date: string;
  cafeterias: CafeteriaMenus[];
}

/** GET /cafeterias?at= 응답 (노션 M1.get_cafeterias) */
export interface CafeteriaSummary {
  id: CafeteriaId;
  name: string;
  status: CafeteriaStatus;
  current_meal: MealCode | null;
  sold_out: string[];
  notices: { text: string; updated_at: string }[];
  last_updated: string | null;
}

export interface CafeteriasResponse {
  as_of: string;
  cafeterias: CafeteriaSummary[];
}

export type FeedbackType = 'cafeteria' | 'service' | 'error';
