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

