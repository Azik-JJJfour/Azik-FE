import { useState } from 'react';
import { hhmmOf, kstDate } from '../api/time';
import { mealName, type MealType } from '../api/types';
import { Icon } from '../components/icons';
import { hasText, num, type Review, type Vote } from './feedbackReport';
import { useOwner } from './context';

const PAGE = 10;

/** 오늘이면 "12:40", 다른 날이면 "12/7 12:40" */
function when(iso: string): string {
  if (iso.slice(0, 10) === kstDate()) return hhmmOf(iso);
  const [, mo, da] = iso.slice(0, 10).split('-').map(Number);
  return `${mo}/${da} ${hhmmOf(iso)}`;
}

const MEAL_ORDER: (MealType | null)[] = ['simple', 'breakfast', 'lunch', 'lunch2', 'dinner', null];

/**
 * 학생 리뷰 목록 (배민 사장님 리뷰처럼 한 명이 남긴 평가를 카드 한 장으로). 최근 것부터 10개씩 더 보기.
 * 필터: 끼니 칩(하나 고르기)과 그 오른쪽 '글 리뷰' 체크 (켜면 한 줄 의견·기타 의견이 있는 리뷰만, 기본으로 켜짐).
 * focus 를 주면 그 메뉴 평가를 카드 맨 앞에 두고 굵게 보여준다 (메뉴 상세에서)
 */
export default function ReviewList({ reviews, focus, showAll }: { reviews: Review[]; focus?: string; showAll?: boolean }) {
  const { cafeteria } = useOwner();
  const [meal, setMeal] = useState<MealType | null | 'all'>('all');
  // showAll: 의견이 적을 때는 글 없이 좋아요·아쉬워요만 누른 평가도 소중해서 처음부터 다 보여 준다
  const [onlyText, setOnlyText] = useState(!showAll && reviews.some(hasText));
  const [shown, setShown] = useState(PAGE);
  if (!reviews.length) return null;

  // 글 리뷰 체크를 먼저 걸고, 끼니 칩의 개수는 그 결과로 센다
  const matched = onlyText ? reviews.filter(hasText) : reviews;
  const meals = MEAL_ORDER.filter((m) => reviews.some((r) => r.meal === m));
  const list = meal === 'all' ? matched : matched.filter((r) => r.meal === meal);
  const left = list.length - shown;
  const reset = () => setShown(PAGE);

  return (
    <div className="reviews">
      <div className="reviews__filter">
        {meals.length > 1 && (
          <div className="reviews__meals" role="group" aria-label="끼니">
            {(['all', ...meals] as const).map((m) => (
              <button
                key={m ?? 'etc'}
                type="button"
                className="chip chip--sm"
                aria-pressed={meal === m}
                onClick={() => (setMeal(m), reset())}
              >
                {m === 'all' ? '전체' : m ? mealName(m, cafeteria.meal_types) : '기타'} <span className="chip__count">{num(m === 'all' ? matched.length : matched.filter((r) => r.meal === m).length)}</span>
              </button>
            ))}
          </div>
        )}
        {meals.length <= 1 && <span className="reviews__total">{onlyText ? '글 리뷰' : '전체'} {num(matched.length)}개</span>}
        <Toggle on={onlyText} onChange={(v) => (setOnlyText(v), reset())} label="글 리뷰" />
      </div>
      {list.length === 0 && <p className="empty">{onlyText ? '글을 남긴 리뷰가 없어요' : '리뷰가 없어요'}</p>}
      <ul className="reviews__list">
        {list.slice(0, shown).map((r) => (
          <ReviewCard key={r.id} review={r} focus={focus} />
        ))}
      </ul>
      {left > 0 && (
        <button type="button" className="more-btn" onClick={() => setShown((n) => n + PAGE)}>
          {num(Math.min(left, PAGE))}개 더 보기 <span>(남은 {num(left)}개)</span>
        </button>
      )}
    </div>
  );
}

/** 켜고 끄는 조건 (체크 표시가 있는 작은 버튼) */
function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" className="filter-check" aria-pressed={on} onClick={() => onChange(!on)}>
      <span className="filter-check__box" aria-hidden="true">
        {on && <Icon name="check" />}
      </span>
      {label}
    </button>
  );
}

function ReviewCard({ review, focus }: { review: Review; focus?: string }) {
  const { cafeteria } = useOwner();
  const votes = focus ? [...review.votes].sort((a, b) => Number(b.name === focus) - Number(a.name === focus)) : review.votes;
  const etc = votes.filter((v) => v.etc);
  return (
    <li className="review">
      <p className="review__meta">
        <span>{review.meal ? mealName(review.meal, cafeteria.meal_types) : '의견'}</span>
        <span>{when(review.at)}</span>
      </p>
      {votes.length > 0 && (
        <div className="review__votes">
          {votes.map((v) => (
            <VoteChip key={v.name} vote={v} strong={v.name === focus} />
          ))}
        </div>
      )}
      {review.text && <LongText text={review.text} />}
      {review.wish.length > 0 && (
        <p className="review__etc">
          <b>먹고 싶은 메뉴</b> {review.wish.join(', ')}
        </p>
      )}
      {etc.map((v) => (
        <p key={v.name} className="review__etc">
          <b>{v.name}</b> {v.etc}
        </p>
      ))}
    </li>
  );
}

/** "👎 짬뽕국 · 짰어요" 처럼 메뉴 하나의 평가. 색만으로 구분하지 않게 아이콘을 같이 쓴다 */
function VoteChip({ vote, strong }: { vote: Vote; strong: boolean }) {
  const why = vote.reasons.filter((r) => r !== '기타' || !vote.etc);
  return (
    <span className={`vote${vote.good ? ' vote--good' : ''}${strong ? ' vote--strong' : ''}`}>
      <Icon name={vote.good ? 'thumbsUpSm' : 'thumbsDownSm'} />
      <span className="sr-only">{vote.good ? '좋아요' : '아쉬워요'}</span>
      {vote.name}
      {why.length > 0 && <span className="vote__why">{why.join(', ')}</span>}
    </span>
  );
}

/** 4줄이 넘는 글은 줄이고, 누르면 펼친다 */
function LongText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 120 || text.split('\n').length > 4;
  if (!long) return <p className="review__text">{text}</p>;
  return (
    <button type="button" className="review__text review__text--long" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
      <span className={open ? undefined : 'clamp-4'}>{text}</span>
      <span className="review__toggle">{open ? '접기' : '전체 보기'}</span>
    </button>
  );
}
