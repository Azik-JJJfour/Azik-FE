import { addDays, kstDate } from '../api/time';

/**
 * JBOB 팀이 식당에 알리는 소식. 학생 화면이나 식당 화면이 바뀌어 사장님이 알아야 할 때 여기에 한 줄 더하고 배포한다.
 * 할 일이나 학생에게 보이는 모습이 바뀌는 것만 적는다 (너무 자주 뜨면 안 읽고 닫게 된다).
 * to: 알릴 식당 이름. 없으면 모든 식당. 최신 소식을 맨 위에 적는다
 * 오래된 소식은 저절로 빠진다: 들어올 때 뜨는 창은 POPUP_DAYS, 더보기 목록은 LIST_DAYS 안의 것만 (기한 지난 항목은 가끔 지운다)
 */
export interface News {
  id: string;
  date: string;
  to?: string[];
  title: string;
  body: string;
}

export const NEWS: News[] = [
  {
    id: '2026-12-18-owner-request',
    date: '2026-12-18',
    title: 'JBOB 팀에 바로 건의할 수 있어요',
    body: '오른쪽 위 더보기(⋯) > JBOB 팀에 요청하기에서 오류 신고, 필요한 기능, 그 밖의 건의를 보내 주세요. 보내 주신 내용은 JBOB 팀이 바로 확인하고 처리할게요.',
  },
  
  {
    id: '2026-12-18-feedback-week',
    date: '2026-12-18',
    title: '학생 의견을 최근 7일로 묶어 볼 수 있어요',
    body: '학생 의견 탭 위에서 [최근 7일]을 누르면 한 주 동안 자주 나온 아쉬움, 다시 내면 좋을 메뉴와 손볼 메뉴를 볼 수 있어요. 오늘 의견이 적은 날은 최근 7일로 먼저 보여 드려요.',
  },
  {
    id: '2026-12-14-one-daily-only',
    date: '2026-12-14',
    to: ['1호관'],
    title: '학생 화면에 오늘의 정식만 보여요',
    body: '덮밥, 우동, 튀김 같은 상시 메뉴는 학생 화면과 품절 관리에서 빠졌어요. 오늘 메뉴에는 정식만 올려 주세요.',
  },
  {
    id: '2026-12-14-photo-viewer',
    date: '2026-12-14',
    to: ['1호관', '6호관'],
    title: '학생이 배식 사진을 크게 볼 수 있어요',
    body: '학생이 사진을 누르면 화면 가득 보여요. 한 상 차림이 잘 보이게 찍어 주세요. 끼니마다 5장까지 올릴 수 있어요.',
  },
  {
    id: '2026-12-14-feedback-report',
    date: '2026-12-14',
    title: '학생 의견이 보고서로 바뀌었어요',
    body: '학생 의견 탭에서 오늘 인기 메뉴와 아쉬운 메뉴, 학생 리뷰를 한눈에 보고 PDF로 저장할 수 있어요.',
  },
  {
    id: '2026-12-14-pin-keyboard',
    date: '2026-12-14',
    title: 'PIN은 휴대폰 숫자 키보드로 입력해요',
    body: '5번 틀리면 5분 동안 잠겨요. 몇 번 틀렸는지 화면에 알려 드려요.',
  },
];

/** 식당 화면에 들어올 때 띄우는 소식은 최근 14일 것만 (새 폰으로 처음 들어와도 지난 소식이 줄줄이 뜨지 않게) */
const POPUP_DAYS = 14;
/** 더보기 > JBOB 소식에는 최근 60일 것만 */
const LIST_DAYS = 60;

const seenKey = (cafeteria: string) => `jbob-owner-news-seen:${cafeteria}`;
/** 오늘을 포함해 최근 days일 안의 소식인지 */
const within = (n: News, days: number) => n.date >= addDays(kstDate(), -(days - 1));

/** 이 식당에 알릴 소식 (최신 것부터, 최근 60일) */
export const newsFor = (cafeteria: string) => NEWS.filter((n) => (!n.to || n.to.includes(cafeteria)) && within(n, LIST_DAYS));

function readSeen(cafeteria: string): string[] {
  try {
    return JSON.parse(localStorage.getItem(seenKey(cafeteria)) ?? '[]');
  } catch {
    return [];
  }
}

/** 이 기기에서 아직 안 본 최근 14일 소식 */
export const unseenNews = (cafeteria: string) => {
  const seen = readSeen(cafeteria);
  return newsFor(cafeteria).filter((n) => within(n, POPUP_DAYS) && !seen.includes(n.id));
};

export function markSeen(cafeteria: string, list: News[]) {
  try {
    localStorage.setItem(seenKey(cafeteria), JSON.stringify([...new Set([...readSeen(cafeteria), ...list.map((n) => n.id)])]));
  } catch {
    /* 저장 못 하면 다음에 한 번 더 뜬다 */
  }
}
