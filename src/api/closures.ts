import type { JebapSign } from '../components/Jebap';

/**
 * 식당 휴무 안내 (식당이 인스타그램·게시물로 알린 것). 서버에 휴무 칸이 없어서 여기 적어 둔다.
 * 운영 상태 계산(status.ts)은 이 날을 쉬는 날로 보고, 배너(student/closures.tsx)는 마지막 휴무일이 지나면 저절로 안 보인다.
 * 제목·설명은 i18n 사전에 번역을 같이 넣는다
 */
export interface Closure {
  /** 식당 이름 (서버 name 그대로) */
  cafeteria: string;
  sign: JebapSign;
  /** 카드 배경색 번호 (styles.css 의 --banner-1~4) */
  tone: 1 | 2 | 3 | 4;
  /** 쉬는 날 (YYYY-MM-DD). 배너 달력은 아직 안 지난 첫 날을 보여 준다 */
  days: string[];
  title: string;
  /** 설명은 until 까지 그 글, 지나면 다음 글 (until 이 없으면 끝까지) */
  sub: { until?: string; text: string }[];
}

export const CLOSURES: Closure[] = [
  {
    cafeteria: '6호관',
    sign: 'bldg6',
    tone: 4,
    days: ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'],
    title: '6호관 12/23~27 휴무',
    sub: [{ until: '2026-12-22', text: '22일(화)은 점심까지만 운영' }, { text: '5일 동안 식당을 쉽니다' }],
  },
  {
    cafeteria: '1호관',
    sign: 'bldg1',
    tone: 2,
    days: ['2026-12-25', '2027-01-01'],
    title: '1호관 12/25 · 1/1 휴무',
    sub: [{ text: '성탄절과 새해 첫날은 쉽니다' }],
  },
];

/** 그 식당이 그날 휴무 안내로 쉬는지 */
export const closedOn = (cafeteria: string, date: string) => CLOSURES.some((c) => c.cafeteria === cafeteria && c.days.includes(date));
