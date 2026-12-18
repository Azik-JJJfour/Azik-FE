import { MEAL_LABEL, type MealType, type OwnerFeedback } from '../api/types';
import { eunNeun, shortName } from '../lib/josa';
import { dateLabel, kstDate } from '../api/time';

/**
 * 학생 의견을 보고서로 묶는다. 메뉴 평가는 학생 화면(RatePage)이 정한 모양의 글로 들어온다:
 *   [중식 메뉴 평가]
 *   간짜장: 좋아요
 *   짬뽕국: 아쉬워요, 짰어요, 기타: 너무 매워요
 *   먹고 싶은 메뉴: 마라탕, 돈가스
 *   한 줄 의견: 국이 좀 짜요
 * 이 모양이 아닌 글(채팅 앱에서 온 의견 등)은 '그 밖의 의견'으로 원문 그대로 둔다.
 * 보여주는 순서·기준은 배달앱 사장님 화면(Uber Eats Manager 등)을 참고했다: 요약 → 많이 나온 아쉬움 → 메뉴별(아쉬움 있는 것 먼저) → 원문
 */

/** 평가가 이보다 적은 메뉴는 비율·막대 없이 숫자만 보여준다 (Play Console 5명, DoorDash 6명처럼 적은 표본은 비율을 숨긴다) */
export const MIN_FOR_RATIO = 5;

export interface ItemScore {
  name: string;
  good: number;
  bad: number;
  reasons: Record<string, number>;
  /** '기타'를 고르고 적은 말. 같은 말은 하나로 묶고 몇 번 나왔는지 센다 (많은 순) */
  etc: Said[];
}

/** 같은 말을 묶은 것 */
export interface Said {
  text: string;
  count: number;
}

export interface MealReport {
  meal: MealType | null;
  raters: number;
  /** 아쉬워요가 하나라도 있는 메뉴 (아쉬워요 많은 순) */
  issues: ItemScore[];
  /** 좋아요만 받은 메뉴 (좋아요 많은 순) */
  liked: ItemScore[];
  /** 이 끼니 인기 메뉴: 좋아요가 가장 많은 것 */
  best: ItemScore | null;
  /** 이 끼니 아쉬운 메뉴: 아쉬워요가 가장 많은 것 (인기 메뉴와 같으면 null) */
  worst: ItemScore | null;
}

export interface Quote {
  text: string;
  meal: MealType | null;
  /** 같은 끼니에 같은 글이 여럿이면 가장 늦은 시각 */
  at: string;
  count: number;
}

/** 학생 한 명이 메뉴 하나에 남긴 평가 */
export interface Vote {
  name: string;
  good: boolean;
  reasons: string[];
  /** '기타'에 적은 말 */
  etc: string;
}

/** 학생 의견 하나 = 리뷰 카드 한 장 (배민 리뷰처럼: 시각 → 평가한 메뉴 → 글) */
export interface Review {
  id: number;
  meal: MealType | null;
  at: string;
  votes: Vote[];
  /** 한 줄 의견, 또는 평가 모양이 아닌 글의 원문 */
  text: string;
  /** 먹고 싶은 메뉴 (쉼표로 나눈 것) */
  wish: string[];
}

/** 글(한 줄 의견·기타 의견)이 있는 리뷰인지 */
export const hasText = (r: Review) => !!r.text || r.wish.length > 0 || r.votes.some((v) => v.etc);

export interface Report {
  total: number;
  raters: number;
  good: number;
  bad: number;
  /** 오늘 한 줄 결론 */
  headline: string;
  /** 오늘 많이 나온 아쉬운 이유 (많은 순) */
  reasons: [string, number][];
  meals: MealReport[];
  best: ItemScore | null;
  worst: ItemScore | null;
  comments: Quote[];
  /** 학생들이 먹고 싶다고 한 메뉴 (많이 나온 순) */
  wishes: Said[];
  others: Quote[];
  /** 모든 리뷰, 최근 것부터 */
  reviews: Review[];
}

const MEAL_BY_LABEL = {
  ...Object.fromEntries(Object.entries(MEAL_LABEL).map(([k, v]) => [v, k])),
  '중식-정식': 'lunch', // 백두관 (mealName)
} as Record<string, MealType>;
const MEAL_ORDER: (MealType | null)[] = ['simple', 'breakfast', 'lunch', 'lunch2', 'dinner', null];
const HEAD = /^\[(.+) 메뉴 평가\]$/;
/** 아쉬운 이유 → 문장 속 말 ("짬뽕국은 짜다는 의견이 많았어요") */
const REASON_PHRASE: Record<string, string> = { 짰어요: '짜다는', '양이 적어요': '양이 적다는', 식었어요: '식었다는' };

const WISH = '먹고 싶은 메뉴: ';
/** "마라탕, 돈가스 / 쌀국수" → ['마라탕', '돈가스', '쌀국수'] (같은 학생이 같은 메뉴를 두 번 적으면 하나로) */
export const splitWish = (text: string) => [...new Set(text.split(/[,，、/·\n]+/).map((s) => s.trim()).filter(Boolean))];

const byCount = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1]);

/** 가장 많이 나온 아쉬운 이유 ('기타' 빼고, 없으면 null) */
export const topReason = (i: ItemScore) => byCount(i.reasons).find(([r]) => r !== '기타') ?? null;

/** 좋아요가 가장 많은 메뉴 (같으면 아쉬워요가 적은 것) */
const pickBest = (items: ItemScore[]) => items.filter((i) => i.good > 0).sort((a, b) => b.good - a.good || a.bad - b.bad)[0] ?? null;
/** 아쉬워요가 가장 많은 메뉴 (같으면 좋아요가 적은 것). 인기 메뉴와 같은 메뉴는 빼고 */
const pickWorst = (items: ItemScore[], best: ItemScore | null) =>
  items.filter((i) => i.bad > 0 && i !== best).sort((a, b) => b.bad - a.bad || a.good - b.good)[0] ?? null;

/** 1234 → "1,234" */
export const num = (n: number) => n.toLocaleString('ko-KR');

/** "짰어요 3, 식었어요 1, 기타 1" */
export const reasonsText = (i: ItemScore, sep = ', ') => byCount(i.reasons).map(([r, n]) => `${r} ${num(n)}`).join(sep);

/** 같은 끼니의 같은 글을 하나로 묶는다 (먼저 온 순서는 그대로, 시각은 가장 늦은 것) */
function groupQuotes(list: Omit<Quote, 'count'>[]): Quote[] {
  const map = new Map<string, Quote>();
  for (const q of list) {
    const key = `${q.meal}|${q.text}`;
    const had = map.get(key);
    if (had) {
      had.count++;
      if (q.at > had.at) had.at = q.at;
    } else map.set(key, { ...q, count: 1 });
  }
  return [...map.values()];
}

export function buildReport(list: OwnerFeedback[]): Report {
  const meals = new Map<MealType | null, { raters: number; items: Map<string, ItemScore> }>();
  const comments: Omit<Quote, 'count'>[] = [];
  const others: Omit<Quote, 'count'>[] = [];
  const etcBy = new Map<ItemScore, Map<string, number>>();
  const reviews: Review[] = [];
  // 띄어쓰기만 다른 메뉴는 하나로 센다 ('마라 탕' = '마라탕'). 이름은 처음 나온 대로 보여준다
  const wishBy = new Map<string, Said>();

  for (const f of list) {
    const [first, ...lines] = f.content.split('\n');
    const head = first.trim().match(HEAD);
    if (!head) {
      others.push({ text: f.content.trim(), meal: f.meal_type, at: f.created_at });
      reviews.push({ id: f.id, meal: f.meal_type, at: f.created_at, votes: [], text: f.content.trim(), wish: [] });
      continue;
    }
    const review: Review = { id: f.id, meal: null, at: f.created_at, votes: [], text: '', wish: [] };
    reviews.push(review);
    const meal = f.meal_type ?? MEAL_BY_LABEL[head[1]] ?? null;
    const m = meals.get(meal) ?? { raters: 0, items: new Map<string, ItemScore>() };
    meals.set(meal, m);
    m.raters++;
    review.meal = meal;
    for (const line of lines) {
      if (line.startsWith(WISH)) {
        review.wish = splitWish(line.slice(WISH.length));
        for (const w of review.wish) {
          const key = w.replace(/\s+/g, '');
          const had = wishBy.get(key);
          if (had) had.count++;
          else wishBy.set(key, { text: w, count: 1 });
        }
        continue;
      }
      if (line.startsWith('한 줄 의견: ')) {
        review.text = line.slice('한 줄 의견: '.length).trim();
        comments.push({ text: review.text, meal, at: f.created_at });
        continue;
      }
      const cut = line.indexOf(': ');
      if (cut < 0) continue;
      const name = line.slice(0, cut).trim();
      const [verdict, ...reasons] = line.slice(cut + 2).split(', ');
      const item = m.items.get(name) ?? { name, good: 0, bad: 0, reasons: {}, etc: [] };
      m.items.set(name, item);
      const vote: Vote = { name, good: verdict === '좋아요', reasons: [], etc: '' };
      if (verdict === '좋아요' || verdict === '아쉬워요') review.votes.push(vote);
      if (verdict === '좋아요') item.good++;
      else if (verdict === '아쉬워요') {
        item.bad++;
        for (const r of reasons) {
          // '기타: 너무 매워요'는 이유는 '기타'로 세고, 적은 말은 그 메뉴 아래에 보여준다
          const [label, etc] = r.split(': ');
          item.reasons[label] = (item.reasons[label] ?? 0) + 1;
          vote.reasons.push(label);
          if (etc?.trim()) vote.etc = etc.trim();
          if (etc?.trim()) {
            const said = etc.trim();
            const m2 = etcBy.get(item) ?? new Map<string, number>();
            etcBy.set(item, m2.set(said, (m2.get(said) ?? 0) + 1));
          }
        }
      }
    }
  }

  for (const [item, said] of etcBy) item.etc = [...said].map(([text, count]) => ({ text, count })).sort((a, b) => b.count - a.count);

  const reports: MealReport[] = MEAL_ORDER.filter((k) => meals.has(k)).map((meal) => {
    const items = [...meals.get(meal)!.items.values()];
    const best = pickBest(items);
    return {
      meal,
      raters: meals.get(meal)!.raters,
      issues: items.filter((i) => i.bad > 0).sort((a, b) => b.bad - a.bad || a.good - b.good),
      liked: items.filter((i) => i.bad === 0).sort((a, b) => b.good - a.good),
      best,
      worst: pickWorst(items, best),
    };
  });

  const all = reports.flatMap((r) => [...r.issues, ...r.liked]);
  const best = pickBest(all);
  const worst = pickWorst(all, best);
  const dayReasons: Record<string, number> = {};
  for (const i of all) for (const [r, n] of Object.entries(i.reasons)) dayReasons[r] = (dayReasons[r] ?? 0) + n;
  const raters = reports.reduce((n, r) => n + r.raters, 0);

  return {
    total: list.length,
    raters,
    good: all.reduce((n, i) => n + i.good, 0),
    bad: all.reduce((n, i) => n + i.bad, 0),
    headline: headline(list.length, raters, best, worst),
    reasons: byCount(dayReasons),
    meals: reports,
    best,
    worst,
    comments: groupQuotes(comments),
    wishes: [...wishBy.values()].sort((a, b) => b.count - a.count),
    others: groupQuotes(others),
    reviews: reviews.sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id),
  };
}

/** 오늘 한 줄 결론. 좋았던 것과 아쉬웠던 것을 한 문장에 */
function headline(total: number, raters: number, best: ItemScore | null, worst: ItemScore | null): string {
  if (!raters) return `오늘 의견 ${num(total)}개가 왔어요`;
  const top = worst && topReason(worst);
  const why = top ? REASON_PHRASE[top[0]] ?? '아쉽다는' : '아쉽다는';
  // 긴 메뉴 이름은 괄호를 떼고 쓴다 ("김치찌개(곱빼기)" → "김치찌개")
  const b = best && eunNeun(shortName(best.name));
  const w = worst && eunNeun(shortName(worst.name));
  if (b && w) return `${b} 반응이 좋았고, ${w} ${why} 의견이 많았어요`;
  if (w) return `${w} ${why} 의견이 많았어요`;
  return '아쉬움 없이 좋아요만 받았어요';
}

/** "2026-12-13" → "12월 13일 (일)" */
export function longDate(date: string): string {
  const [, mo, da] = date.split('-').map(Number);
  return `${mo}월 ${da}일 ${dateLabel(date).slice(-3)}`;
}

/**
 * 보고서를 PDF로 저장: 브라우저 인쇄 창을 연다 (폰에서도 'PDF로 저장' 가능). 인쇄할 때는 화면 대신 문서판(ReportDoc)이 나온다.
 * 저장할 파일 이름이 되도록 잠깐 문서 제목을 바꾼다
 */
export function savePdf(cafeteriaName: string, label: string = kstDate()) {
  const before = document.title;
  document.title = `JBOB 학생 의견 ${cafeteriaName} ${label}`;
  window.addEventListener('afterprint', () => (document.title = before), { once: true });
  window.print();
}
