// 백엔드가 열리기 전까지 쓰는 가짜 API.
// 응답 모양은 노션 MCP 명세(M1 get_cafeterias, M2 get_menu)를 따른다.
// 식당에서 바꾼 내용은 같은 브라우저의 localStorage에 저장돼서, 학생 화면에도 바로 보인다.

import type {
  CafeteriaId,
  CafeteriaMenus,
  CafeteriasResponse,
  FeedbackType,
  ItemStatus,
  Meal,
  MealCode,
  MenuItem,
  MenusResponse,
} from './types';
import { MEAL_LABEL } from './types';
import { kstDate, kstISO } from './time';
import { statusAt } from './status';

const STORAGE_KEY = 'jbob-mock-v1';

/** 시연용 PIN. 실제 PIN은 백엔드에서 관리한다. */
export const MOCK_PINS: Record<CafeteriaId, string> = {
  bldg6: '123456',
  faculty_hall: '654321',
  bldg1: '111111',
};

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

function item(name: string, opts: Partial<MenuItem> = {}): MenuItem {
  return { id: uid('m'), name, price: null, status: 'on_sale', tags: [], ...opts };
}

function seed(date: string): CafeteriaMenus[] {
  return [
    {
      id: 'bldg6',
      name: '6호관 식당',
      location: '학생생활관 6호관 F동 B1',
      status: 'closed',
      last_updated: null,
      meals: [
        {
          meal: 'breakfast_simple',
          open_at: '08:00',
          close_at: '09:00',
          price_label: '1,000원',
          photo_url: null,
          notices: [],
          items: [item('우리밀빵', { price: 1000 }), item('후랑크소시지'), item('요플레')],
        },
        {
          meal: 'breakfast',
          open_at: '08:00',
          close_at: '09:30',
          price_label: '1,000원',
          photo_url: null,
          notices: [],
          items: [item('백미밥'), item('소고기무국', { tags: ['국물', '고기'] }), item('미트볼카레조림'), item('배추김치')],
        },
        {
          meal: 'lunch',
          open_at: '11:40',
          close_at: '13:30',
          price_label: '6,000원',
          photo_url: null,
          notices: [
            { id: uid('n'), text: '탕수육 품절, 군만두로 대체해요', updated_at: `${date}T12:32:00+09:00` },
          ],
          items: [
            item('간짜장', { price: 6000, tags: ['면'] }),
            item('짬뽕국', { tags: ['국물', '매운맛'] }),
            item('수제흑돈탕수육', { status: 'sold_out', tags: ['튀김', '고기'] }),
            item('추가밥'),
            item('그린샐러드&드레싱', { tags: ['채소'] }),
          ],
        },
        {
          meal: 'dinner',
          open_at: '17:00',
          close_at: '18:30',
          price_label: '6,000원',
          photo_url: null,
          notices: [],
          items: [item('백미밥'), item('돼지김치찌개', { tags: ['국물', '매운맛'] }), item('계란말이'), item('배추김치')],
        },
      ],
    },
    {
      id: 'faculty_hall',
      name: '교수회관 돌담식당',
      location: '교수회관',
      status: 'closed',
      last_updated: null,
      meals: [
        {
          meal: 'lunch',
          open_at: '10:30',
          close_at: '15:00',
          price_label: '8,000원 (구성원 7,000원)',
          photo_url: null,
          notices: [],
          items: [
            item('돌담아래순두부', { group: '돌담 밥상', tags: ['국물'] }),
            item('제주도새기국밥', { group: '돌담 밥상', tags: ['국물', '고기'] }),
            item('장인떡만둣국(고기)', { group: '돌담 밥상', status: 'sold_out', tags: ['국물', '고기'] }),
            item('장인떡만둣국(김치)', { group: '돌담 밥상', tags: ['국물', '매운맛'] }),
            item('제주돔베고기국수', { group: '돌담 국수', tags: ['면', '고기'] }),
            item('들기름비빔국수', { group: '돌담 국수', tags: ['면', '채소'] }),
          ],
        },
      ],
    },
  ];
}

interface Store {
  date: string;
  cafeterias: CafeteriaMenus[];
  feedback: { id: string; type: FeedbackType; cafeteria_id?: CafeteriaId; content: string; created_at: string }[];
}

let memory: Store | null = null;

function load(): Store {
  const today = kstDate();
  if (memory && memory.date === today) return memory;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Store;
      if (parsed.date === today) {
        memory = parsed;
        return parsed;
      }
    }
  } catch {
    /* 저장소를 못 쓰면 메모리만 쓴다 */
  }
  memory = { date: today, cafeterias: seed(today), feedback: [] };
  save();
  return memory;
}

function save() {
  if (!memory) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    /* 사진(dataURL)이 커서 넘치면 메모리에만 남긴다 */
  }
}

const delay = <T,>(v: T, ms = 150) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), ms));

function findCafe(id: CafeteriaId): CafeteriaMenus {
  const c = load().cafeterias.find((x) => x.id === id);
  if (!c) throw new Error(`UNKNOWN_CAFETERIA: ${id}`);
  return c;
}

function findMeal(id: CafeteriaId, meal: MealCode): Meal {
  const m = findCafe(id).meals.find((x) => x.meal === meal);
  if (!m) throw new Error(`NO_MENU: ${id} ${meal}`);
  return m;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

function touch(c: CafeteriaMenus) {
  c.last_updated = kstISO();
  save();
}

function withStatus(c: CafeteriaMenus): CafeteriaMenus {
  return { ...c, status: statusAt(c).status };
}

export const mockApi = {
  // ---------- 학생 (로그인 없음) ----------

  /** GET /cafeterias?at= */
  async getCafeterias(): Promise<CafeteriasResponse> {
    const s = load();
    return delay({
      as_of: kstISO(),
      cafeterias: s.cafeterias.map((c) => {
        const { status, meal } = statusAt(c);
        return {
          id: c.id,
          name: c.name,
          status,
          current_meal: status === 'open' && meal ? meal.meal : null,
          sold_out: meal ? meal.items.filter((i) => i.status === 'sold_out').map((i) => i.name) : [],
          notices: meal ? meal.notices.map(({ text, updated_at }) => ({ text, updated_at })) : [],
          last_updated: c.last_updated,
        };
      }),
    });
  },

  /** GET /cafeterias/{id}/menus?date=&meal=  (id를 비우면 전체) */
  async getMenus(params: { cafeteriaId?: CafeteriaId; meal?: MealCode } = {}): Promise<MenusResponse> {
    const s = load();
    const list = s.cafeterias
      .filter((c) => !params.cafeteriaId || c.id === params.cafeteriaId)
      .map(withStatus)
      .map((c) => (params.meal ? { ...c, meals: c.meals.filter((m) => m.meal === params.meal) } : c));
    return delay({ date: s.date, cafeterias: list });
  },

  /** POST /feedback */
  async postFeedback(body: { type: FeedbackType; cafeteria_id?: CafeteriaId; content: string }) {
    const s = load();
    const entry = { id: uid('f'), created_at: kstISO(), ...body };
    s.feedback.push(entry);
    save();
    return delay({ id: entry.id });
  },

  // ---------- 식당 (대표 폰) ----------

  async login(cafeteriaId: CafeteriaId, pin: string): Promise<{ token: string }> {
    await delay(null, 250);
    if (MOCK_PINS[cafeteriaId] !== pin) throw new Error('PIN_MISMATCH');
    return { token: `mock-${cafeteriaId}` };
  },

  async getOwnerToday(cafeteriaId: CafeteriaId): Promise<CafeteriaMenus> {
    return delay(withStatus(findCafe(cafeteriaId)));
  },

  async setItemStatus(cafeteriaId: CafeteriaId, meal: MealCode, itemId: string, status: ItemStatus) {
    const m = findMeal(cafeteriaId, meal);
    const it = m.items.find((i) => i.id === itemId);
    if (it) it.status = status;
    touch(findCafe(cafeteriaId));
    return delay(withStatus(findCafe(cafeteriaId)), 80);
  },

  async setMealSoldOut(cafeteriaId: CafeteriaId, meal: MealCode, soldOut: boolean) {
    findMeal(cafeteriaId, meal).items.forEach((i) => (i.status = soldOut ? 'sold_out' : 'on_sale'));
    touch(findCafe(cafeteriaId));
    return delay(withStatus(findCafe(cafeteriaId)), 80);
  },

  async saveTodayMenu(
    cafeteriaId: CafeteriaId,
    meal: MealCode,
    body: { items: { id?: string; name: string; price: number | null }[]; photo?: File | null },
  ) {
    const m = findMeal(cafeteriaId, meal);
    m.items = body.items.map((x) => {
      const prev = m.items.find((p) => p.id === x.id);
      return prev ? { ...prev, name: x.name, price: x.price } : item(x.name, { price: x.price });
    });
    if (body.photo !== undefined) {
      m.photo_url = body.photo ? await fileToDataUrl(body.photo) : null;
      m.photo_uploaded_at = body.photo ? kstISO() : null;
    }
    touch(findCafe(cafeteriaId));
    return delay(withStatus(findCafe(cafeteriaId)), 250);
  },

  async postNotice(cafeteriaId: CafeteriaId, meal: MealCode, text: string) {
    const m = findMeal(cafeteriaId, meal);
    m.notices = [{ id: uid('n'), text, updated_at: kstISO() }, ...m.notices];
    touch(findCafe(cafeteriaId));
    return delay(withStatus(findCafe(cafeteriaId)), 200);
  },

  async deleteNotice(cafeteriaId: CafeteriaId, meal: MealCode, noticeId: string) {
    const m = findMeal(cafeteriaId, meal);
    m.notices = m.notices.filter((n) => n.id !== noticeId);
    touch(findCafe(cafeteriaId));
    return delay(withStatus(findCafe(cafeteriaId)), 120);
  },

  /** 시연을 처음 상태로 되돌린다 */
  reset() {
    memory = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* noop */
    }
  },
};

export { MEAL_LABEL };
