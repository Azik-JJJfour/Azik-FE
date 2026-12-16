// Azik-MCP 도구 응답 모양 (app/server.py, app/menu.py). 카드는 structuredContent 로 받는다.

export type Code = 'faculty_hall' | 'bldg6' | 'bldg1' | 'baekdu';
export type MealType = 'simple' | 'breakfast' | 'lunch' | 'lunch2' | 'dinner';
export type MealStatus = 'upcoming' | 'open' | 'closed';

export const MEAL_LABEL: Record<MealType, string> = { simple: '간편식', breakfast: '조식', lunch: '중식', lunch2: '중식-일품', dinner: '석식' };
export const CAFETERIA_NAME: Record<Code, string> = { faculty_hall: '교수회관', bldg6: '6호관', bldg1: '1호관', baekdu: '백두관' };

/** 끼니 이름. 백두관은 점심이 정식(lunch)·일품(lunch2) 둘이라 lunch를 '중식-정식'으로 부른다 */
export const mealName = (meal: MealType, code?: Code): string =>
  meal === 'lunch' && code === 'baekdu' ? '중식-정식' : (MEAL_LABEL[meal] ?? meal);

/** get_cafeterias */
export interface Current {
  at: string;
  cafeterias: {
    cafeteria_id: Code;
    name: string;
    is_open: boolean;
    open_meals: { meal: MealType; hours: string; menu_registered: boolean; available: string[] }[];
    upcoming_meals: { meal: MealType; hours: string }[];
    notices: string[];
  }[];
}

export interface Item {
  name: string;
  status: 'on_sale' | 'sold_out';
  sold_out_at?: string;
  substitute?: string | null;
}

export interface Meal {
  meal: MealType;
  hours: string | null; // "11:40~13:30"
  status: MealStatus;
  photo_url: string | null;
  items: Item[];
  notices: string[]; // "13:13 떡갈비 품절 → 돈가스 제공"
}

export interface Day {
  date: string;
  cafeterias: { cafeteria_id: Code; name: string; meals: Meal[] }[];
}

/** get_menu */
export interface Menus {
  now: string;
  days: Day[];
}

/** send_feedback (입력값은 ontoolinput 으로 받는다) */
export interface Receipt {
  receipt_id: number;
  message: string;
}

export interface FeedbackInput {
  type?: 'cafeteria' | 'service';
  content?: string;
  cafeteria_id?: Code;
  meal?: MealType;
}

export interface ToolError {
  error: { code: string; message: string };
}
