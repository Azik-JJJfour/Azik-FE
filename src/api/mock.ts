// 백엔드가 열리기 전까지 쓰는 더미 API. 응답 모양과 규칙은 Azik-BE docs/api-spec.md 를 따른다.
// 식당에서 바꾼 내용은 같은 브라우저의 localStorage에 저장돼서, 학생 화면에도 바로 보인다.

import { ApiError, MEAL_LABEL } from './types';
import type {
  Cafeteria,
  CafeteriaId,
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
  Photo,
  SoldOut,
  SoldOutResult,
} from './types';
import { addDays, isoWeekday, kstDate, kstISO } from './time';
import { loadSession } from '../owner/session';
import type { ForeignLang } from '../lib/i18n';

/** 더미 번역 (서버 없이 다국어 화면을 볼 때). 진짜 서버는 AI가 모든 메뉴를 번역한다. 없는 글은 null */
/** [en, zh, ja, 영어 설명, 로마자] */
const MOCK_TR: Record<string, [string, string, string, string?, string?]> = {
  교수회관: ['Faculty Hall', '教授会馆', '教授会館'],
  '6호관': ['Dorm 6', '6号宿舍楼', '6号館'],
  '1호관': ['Dorm 1', '1号宿舍楼', '1号館'],
  백두관: ['Baekdu Hall', '白头馆', '白頭館'],
  간짜장: ['Ganjjajang', '干炸酱面', 'カンチャジャン', 'Noodles with black bean sauce.', 'Ganjjajang'],
  짬뽕국: ['Jjamppong Soup', '炒码汤', 'チャンポンスープ', 'Spicy jjamppong-style soup.', 'Jjamppongguk'],
  수제흑돈탕수육: ['Black Pork Sweet and Sour', '手工黑猪糖醋肉', '黒豚の酢豚', 'Handmade sweet and sour black pork.', 'Sujeheukdon Tangsuyuk'],
  추가밥: ['Extra Rice', '加饭', 'ご飯おかわり', 'Extra rice.', 'Chugabap'],
  '그린샐러드&드레싱': ['Green Salad', '蔬菜沙拉', 'グリーンサラダ', 'Green salad with dressing.', 'Geurin Saelleodeu & Deuresing'],
  백미밥: ['Steamed Rice', '白米饭', '白ご飯', 'Steamed white rice.', 'Baengmibap'],
  배추김치: ['Kimchi', '辣白菜', 'キムチ', 'Napa cabbage kimchi.', 'Baechu Kimchi'],
  // 교수회관은 메뉴판의 공식 이름 (서버 app/i18n.py OFFICIAL 과 같다)
  돌담아래순두부: ['Soft Tofu Stew', '石墙下软豆腐汤', '石垣の下のスンドゥブ', 'Spicy soft tofu stew.', 'Doldam Arae Sundubu'],
  제주도새기국밥: ['Jeju Pork Soup with Rice', '济州猪肉汤饭', 'チェジュ豚肉クッパ', 'Pork soup with rice.', 'Jeju Dosaegi Gukbap'],
  '장인떡만둣국(고기)': ['Artisan Rice Cake and Meat Dumpling Soup', '匠人年糕饺子汤（肉）', '職人のトックマンドゥクク（肉）', 'Soup with rice cakes and meat dumplings.', 'Jangin Tteok-mandutguk (Gogi)'],
  '장인떡만둣국(김치)': ['Artisan Rice Cake and Kimchi Dumpling Soup', '匠人年糕饺子汤（泡菜）', '職人のトックマンドゥクク（キムチ）', 'Spicy soup with rice cakes and kimchi dumplings.', 'Jangin Tteok-mandutguk (Kimchi)'],
  제주돔베고기국수: ['Jeju Pork Noodle Soup', '济州白切肉面', 'チェジュドムベ肉(ゆで豚)そうめん', 'Noodles with sliced boiled pork.', 'Jeju Dombegogi Guksu'],
  들기름비빔국수: ['Noodles with Perilla Oil', '苏子油拌面', 'えごま油ビビン麺', 'Noodles mixed with perilla oil. No pork.', 'Deulgireum Bibimguksu'],
  '돌담 밥상': ['Doldam Rice Table', '石墙饭桌', '石垣のごはん'],
  '돌담 국수': ['Doldam Noodles', '石墙面', '石垣の麺'],
  군만두: ['Fried Dumplings', '煎饺', '焼き餃子', 'Fried dumplings.', 'Gunmandu'],
  // 식당 안내 (진짜 서버는 위치·가격·안내 글도 AI가 번역한다)
  '학생생활관 6호관 F동 지하 1층': ['Dormitory Building 6, Block F, B1', '学生生活馆6号馆F栋地下1层', '学生寮6号館F棟地下1階'],
  '6호관 CU 편의점 오른쪽 건물 안쪽 계단 또는 관리사무소 서쪽 바깥 계단': [
    'Inner stairs of the building right of the Dorm 6 CU store, or outdoor stairs west of the dorm office',
    '6号馆CU便利店右侧楼内楼梯，或管理办公室西侧室外楼梯',
    '6号館CUコンビニ右の建物内の階段、または管理事務所西側の屋外階段'],
  '외부인 이용 가능': ['Open to visitors', '校外人员可用餐', '学外の方も利用可'],
  '키오스크 카드 결제만 가능, 현금은 식당 문의': ['Kiosk takes cards only; ask staff for cash', '自助点餐机仅限刷卡，现金请询问餐厅', 'キオスクはカードのみ、現金は食堂へ'],
  '8,000원 (잇츠미 조합원 7,000원)': ['₩8,000 (₩7,000 for Itsme co-op members)', '8,000韩元（Itsme合作社会员7,000韩元）', '8,000ウォン（Itsme組合員7,000ウォン）'],
  '1,000원 (재학생)': ['₩1,000 (enrolled students)', '1,000韩元（在校生）', '1,000ウォン（在学生）'],
  '6,000원': ['₩6,000', '6,000韩元', '6,000ウォン'],
  // 시연에서 번역이 빠지지 않게 더미 메뉴 전부 (실제 서버는 AI가 번역한다)
  소불고기덮밥: ['Beef Bulgogi Rice Bowl', '烤牛肉盖饭', '牛プルコギ丼', 'Rice topped with beef bulgogi.', 'So Bulgogi Deopbap'],
  바사삭등심가츠: ['Crispy Pork Loin Cutlet', '酥脆猪里脊炸猪排', 'サクサクロースカツ', 'Crispy fried pork loin cutlet.', 'Basasak Deungsim Gacheu'],
  연어동: ['Salmon Rice Bowl', '三文鱼盖饭', 'サーモン丼', 'Rice topped with salmon.', 'Yeoneodong'],
  새우튀김우동: ['Shrimp Tempura Udon', '炸虾乌冬面', 'エビ天うどん', 'Udon noodle soup with fried shrimp.', 'Saeu Twigim Udong'],
  얼큰김치우동: ['Spicy Kimchi Udon', '香辣泡菜乌冬面', 'ピリ辛キムチうどん', 'Spicy udon noodle soup with kimchi.', 'Eolkeun Gimchi Udong'],
  꼬지어묵우동: ['Fish Cake Skewer Udon', '鱼糕串乌冬面', '串おでんうどん', 'Udon noodle soup with fish cake skewers.', 'Kkoji Eomuk Udong'],
  새우튀김: ['Fried Shrimp', '炸虾', 'エビフライ', 'Fried shrimp.', 'Saeu Twigim'],
  치킨가라아게: ['Chicken Karaage', '日式炸鸡块', '鶏の唐揚げ', 'Japanese-style fried chicken.', 'Chikin Garaage'],
  우리밀빵: ['Korean Wheat Bread', '韩国小麦面包', '国産小麦パン', 'Bread made with Korean wheat.', 'Urimilppang'],
  후랑크소시지: ['Frankfurter Sausage', '法兰克福香肠', 'フランクフルトソーセージ', 'Frankfurter sausage.', 'Hurangkeu Sosiji'],
  요플레: ['Yogurt', '酸奶', 'ヨーグルト', 'Yogurt.', 'Yopeulle'],
  소고기무국: ['Beef and Radish Soup', '牛肉萝卜汤', '牛肉と大根のスープ', 'Soup with beef and radish.', 'Sogogi Muguk'],
  미트볼카레조림: ['Braised Meatballs in Curry', '咖喱炖肉丸', 'ミートボールのカレー煮', 'Meatballs braised in curry sauce.', 'Miteubol Kare Jorim'],
  돼지김치찌개: ['Pork Kimchi Stew', '猪肉泡菜汤', '豚キムチチゲ', 'Kimchi stew with pork.', 'Dwaeji Gimchi Jjigae'],
  계란말이: ['Rolled Omelet', '鸡蛋卷', '卵焼き', 'Korean-style rolled omelet.', 'Gyeranmari'],
  쌀밥: ['Steamed Rice', '白米饭', 'ご飯', 'Plain steamed rice.', 'Ssalbap'],
  된장찌개: ['Soybean Paste Stew', '大酱汤', 'テンジャンチゲ', 'Stew made with soybean paste.', 'Doenjang Jjigae'],
  제육볶음: ['Spicy Stir-fried Pork', '辣炒猪肉', '豚肉の辛味炒め', 'Spicy stir-fried pork.', 'Jeyuk Bokkeum'],
  돈가스: ['Pork Cutlet', '炸猪排', 'とんかつ', 'Fried pork cutlet.', 'Dongaseu'],
  김치찌개: ['Kimchi Stew', '泡菜汤', 'キムチチゲ', 'Stew made with kimchi.', 'Gimchi Jjigae'],
  깍두기: ['Kkakdugi', '萝卜块泡菜', 'カクテキ', 'Diced radish kimchi.', 'Kkakdugi'],
};
const LANG_AT: Record<ForeignLang, 0 | 1 | 2> = { en: 0, zh: 1, ja: 2 };
const mockTr = (ko: string, lang: ForeignLang) => MOCK_TR[ko]?.[LANG_AT[lang]] ?? null;
/** 서버(Azik-BE#87)는 AI가 정하는 기본 반찬 여부를, 더미 데이터는 이름으로 짐작한다 (밥·김치·곁들이 국·나물). 고정 메뉴(교수회관)는 모두 메인 */
function mockBasic(name: string, fixed: boolean): boolean {
  if (fixed || /볶음밥|비빔밥|덮밥|국밥|찌개|탕$/.test(name)) return false;
  return /밥$|김치|깍두기|단무지|겉절이|피클|국$|나물|무침|샐러드|요구르트|우유|주스/.test(name);
}
const mockDesc = (ko: string, lang: ForeignLang) => (lang === "en" ? (MOCK_TR[ko]?.[3] ?? null) : null); // 더미 설명은 영어만

// v3: 끼니별 운영 시간·메뉴 코너·사진 시각이 생겨 저장 모양이 바뀌었다
const STORAGE_KEY = 'jbob-mock-v7'; // v6: 의견이 적은 식당(1호관·백두관) 시연용 의견을 더했다

/** 시연용 식당 링크(slug)와 PIN. 실제 값은 백엔드 seed 가 만든다. */
export const MOCK_LOGINS: Record<string, { cafeteriaId: CafeteriaId; pin: string }> = {
  'demo-faculty': { cafeteriaId: 1, pin: '654321' },
  'demo-6': { cafeteriaId: 2, pin: '123456' },
  'demo-1': { cafeteriaId: 3, pin: '111111' },
  'demo-baekdu': { cafeteriaId: 4, pin: '444444' },
};

const WEEKDAYS = [1, 2, 3, 4, 5];
const EVERYDAY = [1, 2, 3, 4, 5, 6, 7];
const hour = (meal_type: MealType, weekdays: number[], open: string, close: string, price_label: string | null, note: string | null = null) => ({
  meal_type, weekdays, open, close, price_label, note,
});

/** 백엔드 seed 와 같은 값 (Azik-BE app/seed.py) */
const CAFETERIAS: Cafeteria[] = [
  {
    id: 1, name: '교수회관', menu_fixed: true, meal_types: ['lunch'], close_time: '15:00', open_weekdays: WEEKDAYS,
    location: '교수회관',
    info: ['외부인 이용 가능', '키오스크 카드 결제만 가능, 현금은 식당 문의'],
    meal_hours: [hour('lunch', WEEKDAYS, '10:30', '15:00', '8,000원 (잇츠미 조합원 7,000원)')],
  },
  {
    id: 2, name: '6호관', menu_fixed: false, meal_types: ['simple', 'breakfast', 'lunch', 'dinner'], close_time: '19:00', open_weekdays: EVERYDAY,
    location: '학생생활관 6호관 F동 지하 1층',
    directions: '6호관 CU 편의점 오른쪽 건물 안쪽 계단 또는 관리사무소 서쪽 바깥 계단',
    meal_hours: [
      hour('simple', [1, 2, 3, 4, 5, 6], '07:30', '09:30', '1,000원 (재학생)'),
      hour('breakfast', [1, 2, 3, 4, 5, 6], '07:30', '09:30', '6,000원'),
      hour('lunch', WEEKDAYS, '11:40', '13:30', '6,000원'),
      hour('lunch', [6, 7], '11:40', '13:00', '6,000원'),
      hour('dinner', EVERYDAY, '17:00', '19:00', '6,000원'),
    ],
  },
  {
    id: 3, name: '1호관', menu_fixed: false, meal_types: ['simple', 'breakfast', 'lunch', 'dinner'], close_time: '19:00', open_weekdays: EVERYDAY,
    location: '학생생활관 1호관 지하 1층',
    directions: 'GS25 편의점 안쪽',
    info: ['공휴일 휴무, 아침은 토요일도 휴무', '키오스크 주문, 현금과 카드 모두 가능', '문의: 쉐프스키스 070-8900-0900, 010-6363-2028'],
    meal_hours: [
      hour('simple', [1, 2, 3, 4, 5, 7], '07:30', '09:30', '1,000원'),
      hour('breakfast', [1, 2, 3, 4, 5, 7], '07:30', '09:30', '1,000원'),
      hour('lunch', EVERYDAY, '11:00', '14:00', '6,000원'),
      hour('dinner', EVERYDAY, '17:00', '19:00', '6,000원'),
    ],
  },
  {
    id: 4, name: '백두관', menu_fixed: false, meal_types: ['lunch', 'lunch2', 'dinner'], close_time: '18:30', open_weekdays: WEEKDAYS,
    location: '학생회관 1층',
    info: ['외부인 이용 가능', '키오스크 카드 결제만 가능, 현금은 생협 사무실에서 결제 후 이용', '방학 중 일품과 석식 코너 미운영'],
    meal_hours: [
      hour('lunch', WEEKDAYS, '11:00', '14:30', '6,500원 (구성원과 잇츠미 조합원 6,000원, 조합원 3% 추가 적립)', '식권 14:00 마감'),
      hour('lunch2', [1, 2, 3, 4], '11:30', '14:30', '7,000원 (구성원과 잇츠미 조합원 6,500원, 조합원 3% 추가 적립)', '한정 수량, 다 팔리면 마감'),
      hour('dinner', [1, 2, 3, 4], '17:00', '18:30', '6,500원 (구성원과 잇츠미 조합원 6,000원, 조합원 3% 추가 적립)'),
    ],
  },
];

/** date 가 null 이면 고정 메뉴 (운영 요일이면 매일 나옴) */
interface Row {
  id: number;
  cafeteria_id: CafeteriaId;
  date: string | null;
  meal_type: MealType;
  name: string;
  corner: string | null;
}

interface MockPhoto {
  id?: number;
  url: string;
  at: string;
  main?: boolean;
}

/** 대표 사진이 맨 앞, 나머지는 올린 순서 (백엔드와 같게) */
function photosAt(s: Store, key: string): Photo[] {
  const v = s.photos[key];
  const list = (Array.isArray(v) ? v : v ? [v] : []).map((p, i) => ({ ...p, id: p.id ?? -1 - i }));
  return [...list.filter((p) => p.main), ...list.filter((p) => !p.main)].map(({ id, url, at }) => ({ id, url, at }));
}

interface Store {
  date: string;
  nextId: number;
  items: Row[];
  soldOuts: Record<string, SoldOut>; // `${itemId}|${date}`
  photos: Record<string, MockPhoto[] | MockPhoto>; // `${cafeteriaId}|${date}|${meal}`. 예전에 저장된 값은 한 장짜리
  notes?: Record<string, string>; // `${cafeteriaId}|${date}|${meal}` → 안내 문구
  notices?: (Notice & { cafeteria_id: CafeteriaId; date: string; meal_type: MealType })[]; // 끼니 전체 긴급공지
  feedbacks: (FeedbackBody & { id: number; status: string; created_at: string; edit_key?: string })[];
  chatCount: number;
}

function seed(today: string): Store {
  const s: Store = { date: today, nextId: 1, items: [], soldOuts: {}, photos: {}, feedbacks: [], chatCount: 0 };
  const add = (cafeteria_id: CafeteriaId, date: string | null, meal_type: MealType, names: string[], corner: (name: string) => string | null = () => null) =>
    names.map((name) => {
      const r = { id: s.nextId++, cafeteria_id, date, meal_type, name, corner: corner(name) };
      s.items.push(r);
      return r;
    });
  const faculty = add(1, null, 'lunch', ['돌담아래순두부', '제주도새기국밥', '장인떡만둣국(고기)', '장인떡만둣국(김치)', '제주돔베고기국수', '들기름비빔국수'],
    (name) => (name.includes('국수') ? '돌담 국수' : '돌담 밥상'));
  for (const meal of ['lunch', 'dinner'] as const)
    add(3, null, meal, ['소불고기덮밥', '바사삭등심가츠', '연어동', '새우튀김우동', '얼큰김치우동', '꼬지어묵우동', '새우튀김', '치킨가라아게']);
  add(2, today, 'simple', ['우리밀빵', '후랑크소시지', '요플레']);
  add(2, today, 'breakfast', ['백미밥', '소고기무국', '미트볼카레조림', '배추김치']);
  const lunch = add(2, today, 'lunch', ['간짜장', '짬뽕국', '수제흑돈탕수육', '추가밥', '그린샐러드&드레싱']);
  add(2, today, 'dinner', ['백미밥', '돼지김치찌개', '계란말이', '배추김치']);
  add(4, today, 'lunch', ['쌀밥', '된장찌개', '제육볶음', '배추김치']);
  add(4, today, 'lunch2', ['돈가스']);
  add(4, today, 'dinner', ['쌀밥', '김치찌개', '계란말이', '깍두기']);

  s.soldOuts[`${lunch[2].id}|${today}`] = { at: `${today}T12:32:00+09:00`, substitute: '군만두' };
  s.soldOuts[`${faculty[2].id}|${today}`] = { at: `${today}T11:50:00+09:00`, substitute: null }; // 장인떡만둣국(고기)
  s.feedbacks.push({
    id: 1, kind: 'cafeteria', cafeteria_id: 2, meal_type: 'lunch', status: 'accepted',
    content: '돈가스 2개밖에 안 줘요. 5개 주세요!', created_at: `${addDays(today, -1)}T12:40:00+09:00`,
  });
  // 식당 학생 의견 보고서 시연용: 학생 화면 메뉴 평가와 같은 모양의 글 (6호관 오늘 중식·석식)
  const rated: [MealType, string, string[]][] = [
    ['lunch', '12:08', ['간짜장: 좋아요', '수제흑돈탕수육: 좋아요', '짬뽕국: 아쉬워요, 짰어요', '먹고 싶은 메뉴: 마라탕, 돈가스', '한 줄 의견: 짬뽕국이 좀 짜요']],
    ['lunch', '12:15', ['간짜장: 좋아요', '수제흑돈탕수육: 좋아요']],
    ['lunch', '12:21', ['수제흑돈탕수육: 좋아요', '짬뽕국: 아쉬워요, 짰어요']],
    ['lunch', '12:30', ['간짜장: 아쉬워요, 양이 적어요', '수제흑돈탕수육: 좋아요', '먹고 싶은 메뉴: 마라 탕', '한 줄 의견: 탕수육 또 나왔으면 좋겠어요']],
    ['lunch', '12:36', ['짬뽕국: 아쉬워요, 식었어요', '그린샐러드&드레싱: 좋아요']],
    ['lunch', '12:44', ['간짜장: 좋아요', '수제흑돈탕수육: 좋아요', '짬뽕국: 아쉬워요, 짰어요']],
    ['lunch', '12:52', ['추가밥: 좋아요', '짬뽕국: 아쉬워요, 기타: 면이 불었어요']],
    ['dinner', '17:40', ['돼지김치찌개: 좋아요', '계란말이: 좋아요']],
    ['dinner', '17:58', ['계란말이: 좋아요', '한 줄 의견: 계란말이 맛있어요']],
  ];
  for (const [meal, hhmm, lines] of rated)
    s.feedbacks.push({
      id: s.feedbacks.length + 1, kind: 'cafeteria', cafeteria_id: 2, meal_type: meal, status: 'accepted',
      content: [`[${MEAL_LABEL[meal]} 메뉴 평가]`, ...lines].join('\n'), created_at: `${today}T${hhmm}:00+09:00`,
    });
  s.feedbacks.push({
    id: s.feedbacks.length + 1, kind: 'cafeteria', cafeteria_id: 2, meal_type: 'lunch', status: 'accepted',
    content: '배식 줄이 너무 길어요. 12시 반쯤엔 20분 기다렸어요', created_at: `${today}T12:58:00+09:00`,
  });
  // 의견이 적은 식당 시연용: 1호관은 오늘 2개 + 이번 주 중식·석식 6개(최근 7일로 묶으면 숫자 요약), 백두관은 이번 주 2개뿐(글만 보여 준다)
  const few: [CafeteriaId, number, string, string[], MealType?][] = [
    [3, 0, '12:10', ['소불고기덮밥: 좋아요', '새우튀김우동: 좋아요']],
    [3, -1, '17:40', ['바사삭등심가츠: 좋아요', '얼큰김치우동: 좋아요'], 'dinner'],
    [3, -3, '18:05', ['연어동: 아쉬워요, 양이 적어요', '한 줄 의견: 연어가 좀 적어요'], 'dinner'],
    [3, 0, '12:32', ['소불고기덮밥: 좋아요', '얼큰김치우동: 아쉬워요, 짰어요', '한 줄 의견: 우동 국물이 좀 짜요']],
    [3, -1, '12:20', ['바사삭등심가츠: 좋아요', '연어동: 좋아요']],
    [3, -2, '12:05', ['소불고기덮밥: 아쉬워요, 양이 적어요', '먹고 싶은 메뉴: 마라탕']],
    [3, -2, '12:45', ['얼큰김치우동: 아쉬워요, 짰어요', '새우튀김우동: 좋아요']],
    [3, -3, '12:40', ['치킨가라아게: 좋아요', '바사삭등심가츠: 좋아요']],
    [3, -5, '12:18', ['소불고기덮밥: 좋아요', '한 줄 의견: 덮밥 소스가 맛있어요']],
    [4, -1, '12:25', ['제육볶음: 좋아요', '한 줄 의견: 제육 양이 넉넉해요']],
    [4, -4, '12:50', ['된장찌개: 아쉬워요, 식었어요']],
  ];
  for (const [cafeteria_id, ago, hhmm, lines, meal = 'lunch'] of few)
    s.feedbacks.push({
      id: s.feedbacks.length + 1, kind: 'cafeteria', cafeteria_id, meal_type: meal, status: 'accepted',
      content: [`[${MEAL_LABEL[meal]} 메뉴 평가]`, ...lines].join('\n'), created_at: `${addDays(today, ago)}T${hhmm}:00+09:00`,
    });
  return s;
}

let memory: Store | null = null;
/** 식당 링크별 PIN 틀린 횟수와 잠금이 풀리는 시각 */
const pinFails: Record<string, { count: number; until: number }> = {};

function load(): Store {
  const today = kstDate();
  if (memory && memory.date === today) return memory;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Store | null;
    if (parsed?.date === today) return (memory = parsed);
  } catch {
    /* 저장소를 못 쓰면 메모리만 쓴다 */
  }
  memory = seed(today);
  save();
  return memory;
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    /* 사진(dataURL)이 커서 넘치면 메모리에만 남긴다 */
  }
}

const delay = <T,>(v: T, ms = 150) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), ms));

/** 토큰 대신 저장된 로그인 정보로 내 식당을 찾는다 (실제 서버의 401 과 같게) */
function me(): Cafeteria {
  const c = CAFETERIAS.find((x) => x.id === loadSession()?.cafeteria.id);
  if (!c) throw new ApiError(401, '다시 로그인해 주세요.');
  return c;
}

function notFixed(c: Cafeteria) {
  if (c.menu_fixed) throw new ApiError(403, '고정 메뉴 식당은 메뉴를 등록하지 않습니다.');
}

function checkMeal(c: Cafeteria, meal: MealType) {
  if (!c.meal_types.includes(meal)) throw new ApiError(400, `이 식당에 없는 끼니입니다: ${meal}`);
}

function myItem(itemId: number): Row {
  const it = load().items.find((i) => i.id === itemId && i.cafeteria_id === me().id);
  if (!it) throw new ApiError(404, '이 식당의 메뉴가 아닙니다.');
  return it;
}

const fileToDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });

export const mockApi = {
  // ---------- 학생 (로그인 없음) ----------

  /** GET /api/cafeterias */
  async getCafeterias(lang?: ForeignLang): Promise<Cafeteria[]> {
    if (!lang) return delay(CAFETERIAS);
    const t = (ko: string | null | undefined) => (ko ? mockTr(ko, lang) : null);
    return delay(CAFETERIAS.map((c) => ({
      ...c, name_tr: t(c.name), location_tr: t(c.location), directions_tr: t(c.directions), info_tr: c.info?.map((x) => t(x) ?? x),
      meal_hours: c.meal_hours.map((h) => ({ ...h, price_label_tr: t(h.price_label), note_tr: t(h.note) })),
    })));
  },

  /** GET /api/menus — 백엔드 get_menus 와 같은 규칙 */
  async getMenus(p: MenusQuery = {}): Promise<MenusResponse> {
    const s = load();
    let start = p.date ?? s.date;
    let end = start;
    if (p.from || p.to) {
      if (p.date || !(p.from && p.to)) throw new ApiError(400, '기간은 from과 to를 함께 써야 하고, date와 같이 쓸 수 없습니다.');
      [start, end] = [p.from, p.to];
      if (start > end || addDays(start, 13) < end) throw new ApiError(400, '기간은 from ≤ to, 최대 14일입니다.');
    }
    const days: MenusResponse['days'] = [];
    for (let d = start; d <= end; d = addDays(d, 1)) {
      const cafeterias = CAFETERIAS.filter((c) => p.cafeteria_id == null || c.id === p.cafeteria_id).map((c) => {
        const open = c.open_weekdays.includes(isoWeekday(d));
        const meals = c.meal_types
          .filter((mt) => !p.meal_type || mt === p.meal_type)
          .map((mt) => {
            const mine = s.items.filter((i) => i.cafeteria_id === c.id && i.meal_type === mt);
            const todays = [...mine.filter((i) => i.date === d), ...(open ? mine.filter((i) => i.date === null) : [])];
            return {
              meal_type: mt,
              note: s.notes?.[`${c.id}|${d}|${mt}`] ?? null,
              notices: (s.notices ?? [])
                .filter((n) => n.cafeteria_id === c.id && n.date === d && n.meal_type === mt)
                .map(({ id, at, content }) => ({ id, at, content, ...(p.lang && { content_tr: mockTr(content, p.lang) }) })),
              photos: photosAt(s, `${c.id}|${d}|${mt}`),
              photo_url: photosAt(s, `${c.id}|${d}|${mt}`)[0]?.url ?? null,
              photo_uploaded_at: photosAt(s, `${c.id}|${d}|${mt}`)[0]?.at ?? null,
              items: todays.map((i) => ({
                id: i.id, name: i.name, corner: i.corner, fixed: i.date === null, basic: mockBasic(i.name, i.date === null),
                sold_out: ((so) => so && p.lang ? { ...so, substitute_tr: so.substitute && mockTr(so.substitute, p.lang) } : so)(s.soldOuts[`${i.id}|${d}`] ?? null),
                ...(p.lang && { name_tr: mockTr(i.name, p.lang), name_roman: MOCK_TR[i.name]?.[4] ?? null, description: mockDesc(i.name, p.lang), corner_tr: i.corner && mockTr(i.corner, p.lang) }),
              })),
            };
          })
          .filter((m) => m.items.length || m.photo_url || m.note || m.notices.length);
        return { id: c.id, name: c.name, ...(p.lang && { name_tr: mockTr(c.name, p.lang) }), meals };
      });
      days.push({ date: d, cafeterias });
    }
    return delay({ days });
  },

  /** POST /api/feedbacks — 실제 서버처럼 언제나 pending 으로 답한다 */
  /** PUT /api/push — 더미 데이터에서는 알림을 보내지 않으니 받은 것처럼만 한다 */
  async subscribePush(_token: string, _ids: number[]): Promise<void> {
    await delay(null, 80);
  },

  async postFeedback(body: FeedbackBody): Promise<FeedbackResult> {
    if (!body.content || body.content.length > 1000) throw new ApiError(422, '의견은 1~1000자로 써 주세요.');
    if (body.kind === 'cafeteria' && body.cafeteria_id == null) throw new ApiError(422, '식당 의견에는 cafeteria_id가 필요합니다.');
    const s = load();
    const id = s.feedbacks.length + 1;
    const edit_key = crypto.randomUUID();
    const { replaces, ...rest } = body;
    const old = s.feedbacks.find((f) => f.id === replaces?.id && f.edit_key === replaces?.edit_key && f.status !== 'replaced');
    if (old) old.status = 'replaced';
    s.feedbacks.push({ ...rest, id, status: 'pending', created_at: kstISO(), edit_key });
    save();
    return delay({ id, status: 'pending' as const, edit_key });
  },

  /** POST /api/chat — 하루 2회 */
  async chat(message: string, _turnstile_token?: string): Promise<ChatResult> {
    if (!message || message.length > 500) throw new ApiError(422, '질문은 1~500자로 써 주세요.');
    const s = load();
    if (s.chatCount >= 2) throw new ApiError(429, '오늘 질문 횟수를 다 썼어요.', { guide_url: '/claude-guide' });
    s.chatCount++;
    save();
    return delay({ reply: `(더미 답변) "${message}" — 서버를 연결하면 제미나이가 답해요.`, remaining: 2 - s.chatCount }, 400);
  },

  // ---------- 식당 (대표 폰) ----------

  /** GET /api/owner/cafeterias/{slug} — 로그인 화면용 식당 이름 */
  async getOwnerCafeteriaName(slug: string): Promise<{ name: string }> {
    const l = MOCK_LOGINS[slug];
    if (!l) throw new ApiError(404, '없는 식당 링크입니다.');
    return delay({ name: CAFETERIAS.find((c) => c.id === l.cafeteriaId)!.name }, 100);
  },

  /** PUT /api/owner/pin — 더미 데이터에서는 이 브라우저를 새로 열 때까지만 바뀐다 */
  async changePin(current_pin: string, new_pin: string): Promise<void> {
    const id = me().id;
    const l = Object.values(MOCK_LOGINS).find((x) => x.cafeteriaId === id)!;
    if (l.pin !== current_pin) throw new ApiError(401, 'PIN이 올바르지 않습니다.');
    if (!/^[0-9]{6}$/.test(new_pin)) throw new ApiError(422, '새 PIN은 숫자 6자리여야 합니다.');
    l.pin = new_pin;
    await delay(null, 200);
  },

  /** POST /api/owner/login */
  async login(slug: string, pin: string): Promise<LoginResult> {
    await delay(null, 250);
    const l = MOCK_LOGINS[slug];
    if (!l) throw new ApiError(404, '없는 식당 링크입니다.');
    // 5번 틀리면 5분 잠근다 (시연·테스트용, 이 탭을 여는 동안만 기억).
    // 서버에 제안한 대로(Azik-BE #33) 틀리면 남은 횟수를 주고, 5번째는 바로 잠금(429)으로 답한다
    const lock = (pinFails[slug] ??= { count: 0, until: 0 });
    const locked = () => new ApiError(429, 'PIN을 5번 틀려서 잠겼어요. 5분 뒤에 다시 해 주세요.');
    if (lock.until > Date.now()) throw locked();
    if (l.pin !== pin) {
      if (++lock.count >= 5) {
        Object.assign(lock, { count: 0, until: Date.now() + 5 * 60_000 });
        throw locked();
      }
      throw new ApiError(401, 'PIN이 올바르지 않습니다.', { remaining: 5 - lock.count });
    }
    lock.count = 0;
    const { open_weekdays: _, ...cafeteria } = CAFETERIAS.find((c) => c.id === l.cafeteriaId)!;
    return { token: `mock-${l.cafeteriaId}`, cafeteria };
  },

  /** POST /api/owner/menus/parse — 글은 한 줄에 메뉴 하나로, 사진은 예시 초안으로 */
  async parseMenus(src: { images: File[] } | { text: string }): Promise<{ items: DraftItem[]; notes: DraftNote[] }> {
    const c = me();
    notFixed(c);
    const meal_type = c.meal_types.includes('lunch') ? 'lunch' : c.meal_types[0];
    if ('images' in src) {
      const monday = addDays(kstDate(), 8 - isoWeekday(kstDate())); // 다음 주 월요일부터 7일치
      const items = Array.from({ length: 7 }, (_, i) => addDays(monday, i)).flatMap((date) =>
        ['백미밥', '소고기무국', '떡갈비', '배추김치'].map((name) => ({ date, meal_type, name })),
      );
      // 진짜 서버처럼 시간이 걸리게 (읽는 중 화면의 문구가 바뀌는 걸 볼 수 있게)
      return delay({ items, notes: [{ date: monday, meal_type, note: '50개 한정' }] }, 9000);
    }
    const names = src.text.split('\n').map((t) => t.trim()).filter(Boolean);
    return delay({ items: names.map((name) => ({ date: kstDate(), meal_type, name })), notes: [] }, 600);
  },

  /** PUT /api/owner/menus — 요청에 든 날짜의 메뉴를 요청대로 바꾼다. 날짜·끼니·이름이 그대로인 메뉴는 id와 품절 표시가 남는다 */
  async saveMenus(items: DraftItem[], extraDates: string[], notes?: DraftNote[]): Promise<{ dates: string[] }> {
    const c = me();
    notFixed(c);
    items.forEach((i) => checkMeal(c, i.meal_type));
    const s = load();
    const dates = [...new Set([...items.map((i) => i.date), ...extraDates])].sort();
    const mine = (i: Row) => i.cafeteria_id === c.id && !!i.date && dates.includes(i.date);
    const old = s.items.filter(mine); // 다 돌고 남는 것이 요청에서 빠졌거나 이름이 바뀐 메뉴
    s.items = s.items.filter((i) => !mine(i));
    for (const i of items) {
      const same = old.findIndex((o) => o.date === i.date && o.meal_type === i.meal_type && o.name === i.name);
      s.items.push(same < 0 ? { id: s.nextId++, cafeteria_id: c.id, corner: null, ...i } : old.splice(same, 1)[0]);
    }
    for (const k of Object.keys(s.soldOuts)) if (old.some((o) => o.id === Number(k.split('|')[0]))) delete s.soldOuts[k];
    if (notes) {
      const kept = Object.entries(s.notes ?? {}).filter(([k]) => !dates.some((d) => k.startsWith(`${c.id}|${d}|`)));
      s.notes = Object.fromEntries([...kept, ...notes.map((n) => [`${c.id}|${n.date}|${n.meal_type}`, n.note])]);
    }
    save();
    return delay({ dates }, 250);
  },

  /** POST /api/owner/photos — 오늘 날짜로 끼니마다 5장까지 쌓는다 */
  async uploadPhoto(meal_type: MealType, image: File): Promise<{ id: number; meal_type: MealType; photo_url: string }> {
    const c = me();
    if (c.menu_fixed) throw new ApiError(403, '고정 메뉴 식당은 사진을 등록하지 않습니다.');
    checkMeal(c, meal_type);
    if (image.size > 10 * 1024 * 1024) throw new ApiError(413, '사진은 10MB까지 올릴 수 있습니다.');
    if (!['image/jpeg', 'image/png'].includes(image.type)) throw new ApiError(400, 'jpg 또는 png 사진만 올릴 수 있습니다.');
    const s = load();
    const key = `${c.id}|${s.date}|${meal_type}`;
    const v = s.photos[key];
    const raw = Array.isArray(v) ? v : v ? [v] : [];
    if (raw.length >= 5) throw new ApiError(409, '사진은 끼니마다 5장까지 올릴 수 있습니다. 한 장을 지우고 올려 주세요.');
    const photo_url = await fileToDataUrl(image);
    const id = s.nextId++;
    s.photos[key] = [...raw, { id, url: photo_url, at: kstISO() }];
    save();
    return delay({ id, meal_type, photo_url }, 250);
  },

  /** PUT /api/owner/photos/{id}/main */
  async setMainPhoto(id: number): Promise<void> {
    const s = load();
    const key = Object.keys(s.photos).find((k) => k.startsWith(`${me().id}|`) && photosAt(s, k).some((p) => p.id === id));
    if (!key) throw new ApiError(404, '사진을 찾을 수 없습니다.');
    s.photos[key] = photosAt(s, key).map((p) => ({ ...p, main: p.id === id }));
    save();
    return delay(undefined);
  },

  /** DELETE /api/owner/photos/{id} — 대표를 지우면 남은 사진 중 먼저 올린 것이 대표 */
  async deletePhoto(id: number): Promise<void> {
    const s = load();
    for (const key of Object.keys(s.photos).filter((k) => k.startsWith(`${me().id}|`))) {
      const v = s.photos[key];
      const raw = (Array.isArray(v) ? v : [v]).map((p, i) => ({ ...p, id: p.id ?? -1 - i }));
      s.photos[key] = raw.filter((p) => p.id !== id);
    }
    save();
    return delay(undefined);
  },

  /** PUT /api/owner/sold-outs/{id} — 이미 품절이면 대체 메뉴만 고친다 (시각 유지) */
  async setSoldOut(menuItemId: number, substitute?: string | null): Promise<SoldOutResult> {
    const it = myItem(menuItemId);
    const s = load();
    if (it.date !== null && it.date !== s.date) throw new ApiError(400, '오늘 메뉴만 품절로 바꿀 수 있습니다.');
    const key = `${menuItemId}|${s.date}`;
    s.soldOuts[key] = { at: s.soldOuts[key]?.at ?? kstISO(), substitute: substitute || null };
    save();
    return delay({ menu_item_id: menuItemId, ...s.soldOuts[key] }, 80);
  },

  /** DELETE /api/owner/sold-outs/{id} */
  async clearSoldOut(menuItemId: number): Promise<void> {
    myItem(menuItemId);
    const s = load();
    delete s.soldOuts[`${menuItemId}|${s.date}`];
    save();
    await delay(null, 80);
  },

  /** POST /api/owner/notices — 오늘 날짜로 올린다. 메뉴가 없는 끼니에도 올릴 수 있다 */
  async postNotice(meal_type: MealType, content: string): Promise<Notice & { meal_type: MealType }> {
    const c = me();
    checkMeal(c, meal_type);
    content = content.trim();
    if (!content || content.length > 100) throw new ApiError(422, '공지는 1~100자로 써 주세요.');
    const s = load();
    const n = { id: s.nextId++, at: kstISO(), content };
    (s.notices ??= []).push({ ...n, cafeteria_id: c.id, date: s.date, meal_type });
    save();
    return delay({ ...n, meal_type }, 80);
  },

  /** DELETE /api/owner/notices/{id} — 남의 식당 공지나 이미 내린 공지면 아무것도 지우지 않는다 */
  async deleteNotice(id: number): Promise<void> {
    const c = me();
    const s = load();
    s.notices = (s.notices ?? []).filter((n) => !(n.id === id && n.cafeteria_id === c.id));
    save();
    await delay(null, 80);
  },

  /** GET /api/owner/feedbacks — 관리자가 '반영'으로 고른 내 식당 의견 */
  async getOwnerFeedbacks(days = 1): Promise<OwnerFeedback[]> {
    const id = me().id;
    // 서버는 식당이 처음 본 날(shown_at)로 고르는데, 더미 데이터는 쓴 날을 처음 본 날로 친다
    const since = addDays(kstDate(), -(days - 1));
    return delay(
      load()
        .feedbacks.filter((f) => f.kind === 'cafeteria' && f.cafeteria_id === id && f.status === 'accepted' && f.created_at.slice(0, 10) >= since)
        .map((f) => ({ id: f.id, meal_type: f.meal_type ?? null, content: f.content, created_at: f.created_at, shown_at: f.created_at })),
    );
  },

  /** GET /api/owner/feedbacks?from=&to= — 학생이 그 기간에 쓴 반영된 의견 */
  async getOwnerFeedbacksBetween(from: string, to: string): Promise<OwnerFeedback[]> {
    const id = me().id;
    return delay(
      load()
        .feedbacks.filter((f) => f.kind === 'cafeteria' && f.cafeteria_id === id && f.status === 'accepted' && f.created_at.slice(0, 10) >= from && f.created_at.slice(0, 10) <= to)
        .map((f) => ({ id: f.id, meal_type: f.meal_type ?? null, content: f.content, created_at: f.created_at })),
    );
  },

  /** GET /api/owner/reports — 반영된 의견이 있는 날짜·끼니 (최근 60일, 최신부터) */
  async getOwnerReports(): Promise<OwnerReport[]> {
    const id = me().id;
    const since = addDays(kstDate(), -59);
    const counts = new Map<string, number>();
    for (const f of load().feedbacks) {
      const day = f.created_at.slice(0, 10);
      if (f.kind === 'cafeteria' && f.cafeteria_id === id && f.status === 'accepted' && f.meal_type && day >= since) {
        const k = `${day}|${f.meal_type}`;
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
    const order = Object.keys(MEAL_LABEL);
    return delay(
      [...counts]
        .map(([k, count]) => {
          const [date, meal_type] = k.split('|');
          return { date, meal_type: meal_type as MealType, count };
        })
        .sort((a, b) => b.date.localeCompare(a.date) || order.indexOf(a.meal_type) - order.indexOf(b.meal_type)),
    );
  },

  /** PUT /api/owner/push — 더미 데이터에서는 받은 것처럼만 한다 */
  async setOwnerPush(_token: string, _on: boolean): Promise<void> {
    me();
    await delay(null, 80);
  },

  /** POST /api/owner/requests — 더미 데이터에서는 받은 것처럼만 한다 (디스코드·시트에는 안 간다) */
  async sendOwnerRequest(kind: OwnerRequestKind, content: string): Promise<{ id: number; status: 'open' }> {
    me();
    const text = content.trim();
    if (!['bug', 'feature', 'etc'].includes(kind) || !text || text.length > 1000) throw new ApiError(422, '요청 내용을 확인해 주세요.');
    return delay({ id: Date.now(), status: 'open' as const }, 300);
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
