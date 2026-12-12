import { Fragment } from 'react';
import { noticesOf } from '../api/status';
import { hhmmOf } from '../api/time';
import type { Meal, MenuItem } from '../api/types';

/** 배식 사진. 없으면 메뉴가 밀리지 않게 한 줄 높이의 회색 자리에 안내 문구 */
export function MealPhoto({ meal, className }: { meal: Meal | undefined; className: string }) {
  return (
    <div className={`photo ${className}${meal?.photo_url ? '' : ' photo--empty'}`}>
      {meal?.photo_url ? <img src={meal.photo_url} alt="배식 사진" /> : '아직 사진이 올라오지 않았어요'}
      {meal?.photo_url && meal.photo_uploaded_at && <span className="photo__badge">{hhmmOf(meal.photo_uploaded_at)} 올림</span>}
    </div>
  );
}

/** 식당이 적은 안내(50개 한정, 미운영)와 긴급공지 (끼니 전체 공지 + 품절·대체 메뉴) */
export function Notices({ meal }: { meal: Meal | undefined }) {
  const list = noticesOf(meal);
  if (!list.length && !meal?.note) return null;
  return (
    <div className="notices">
      {meal?.note && <p className="notice">{meal.note}</p>}
      {list.map((n) => (
        <p key={n.key} className="notice">
          <b>{n.time}</b>
          {n.text}
        </p>
      ))}
    </div>
  );
}

export const SoldOutBadge = () => <span className="badge-soldout">품절</span>;

/** "간짜장, 짬뽕국, ~~탕수육~~ [품절] 단무지" 한 줄 메뉴 */
export function InlineMenu({ items }: { items: MenuItem[] }) {
  return (
    <p className="inline-menu">
      {items.map((i, idx) => (
        <Fragment key={i.id}>
          <span className={i.sold_out ? 'is-soldout' : undefined}>
            {i.name}
            {!i.sold_out && idx < items.length - 1 ? ',' : ''}
          </span>
          {i.sold_out && <SoldOutBadge />}
        </Fragment>
      ))}
    </p>
  );
}

/** 교수회관처럼 메뉴가 많은 식당: 옆으로 넘기는 메뉴 카드 */
export function MenuCards({ items }: { items: MenuItem[] }) {
  return (
    <div className="menu-cards">
      {items.map((i) => (
        <div key={i.id} className={`menu-card${i.sold_out ? ' menu-card--soldout' : ''}`}>
          {i.sold_out && <span className="badge-soldout badge-soldout--solid">품절</span>}
          <span>{i.name}</span>
        </div>
      ))}
    </div>
  );
}

/** 메뉴가 없을 때 빈 화면 대신 보여주는 그림과 안내 (쉬는 날이면 휴무 안내). small 은 홈 카드용 가로형 */
export function EmptyMenu({ closed, small }: { closed: boolean; small?: boolean }) {
  return (
    <div className={`empty-menu${small ? ' empty-menu--small' : ''}`}>
      <svg className="empty-menu__art" viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="32" fill="var(--brand-soft)" />
        <path d="M18 40a14 14 0 0 1 28 0" fill="none" stroke="var(--brand)" strokeWidth="3" />
        <path d="M14 42h36" stroke="var(--brand)" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="23" r="2.5" fill="var(--brand)" />
      </svg>
      <div>
        <p className="empty-menu__title">{closed ? '오늘은 쉬는 날이에요' : '메뉴 준비 중이에요'}</p>
        <p className="empty-menu__sub">{closed ? '다음 운영일에 다시 찾아와 주세요' : '식당에서 메뉴를 올리면 바로 보여요'}</p>
      </div>
    </div>
  );
}


