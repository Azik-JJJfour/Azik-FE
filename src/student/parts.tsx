import { Fragment, useRef, useState } from 'react';
import { noticesOf } from '../api/status';
import { hhmmOf } from '../api/time';
import { MEAL_LABEL, type Meal, type MenuItem, type Photo } from '../api/types';
import { fixedPhotoOf } from './fixedPhotos';
import { PhotoArrows, PhotoModal } from './PhotoModal';

/** 대표 사진이 맨 앞. 예전 서버처럼 photos 가 없으면 대표 사진 한 장으로 */
const photosOf = (meal: Meal | undefined): Photo[] =>
  meal?.photos?.length ? meal.photos : meal?.photo_url ? [{ id: 0, url: meal.photo_url, at: meal.photo_uploaded_at ?? '' }] : [];

/** 사진 줄을 from 번째에서 옆 장으로 넘긴다 (dir 1 다음, -1 이전) */
const slide = (t: HTMLDivElement | null, from: number, dir: 1 | -1) => t?.scrollTo({ left: (from + dir) * t.clientWidth, behavior: 'smooth' });

/**
 * 배식 사진. 없으면 메뉴가 밀리지 않게 한 줄 높이의 회색 자리에 안내 문구.
 * swipe 면 (식당 상세) 여러 장을 옆으로 밀거나 화살표로 넘겨 보고, 누르면 잘리지 않은 사진을 모달로 크게 띄운다.
 * 아니면 대표 사진 한 장만 보여준다 (홈 카드는 눌러서 들어가야 하므로)
 */
export function MealPhoto({ meal, className, swipe }: { meal: Meal | undefined; className: string; swipe?: boolean }) {
  const photos = photosOf(meal);
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  if (!photos.length) return <div className={`photo photo--empty ${className}`}>아직 사진이 올라오지 않았어요</div>;
  if (!swipe) {
    return (
      <div className={`photo ${className}`}>
        <img src={photos[0].url} alt="배식 사진" loading="lazy" decoding="async" />
        {photos[0].at && <span className="photo__badge">업데이트 {hhmmOf(photos[0].at)}</span>}
      </div>
    );
  }
  // 크게 보다가 닫으면 마지막으로 본 사진에 맞춰 둔다
  const close = (at: number) => {
    setViewing(null);
    if (track.current) track.current.scrollLeft = at * track.current.clientWidth;
  };
  const at = photos[index]?.at;
  const many = photos.length > 1;
  return (
    <div className={`photo photo-swipe ${className}`}>
      <div
        ref={track}
        className="photo-swipe__track"
        role="group"
        aria-label={many ? `배식 사진 ${photos.length}장, 옆으로 밀어서 넘기기` : '배식 사진'}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {photos.map((p, i) => (
          <button key={p.id} type="button" className="photo-swipe__item" onClick={() => setViewing(i)}>
            <img src={p.url} alt={many ? `배식 사진 ${i + 1}, 크게 보기` : '배식 사진, 크게 보기'} loading={i ? 'lazy' : undefined} decoding="async" />
          </button>
        ))}
      </div>
      {at && <span className="photo__badge">업데이트 {hhmmOf(at)}</span>}
      {many && (
        <>
          <span className="photo-swipe__count">
            {index + 1}/{photos.length}
          </span>
          <span className="photo-swipe__dots" aria-hidden="true">
            {photos.map((p, i) => (
              <span key={p.id} className={i === index ? 'is-on' : undefined} />
            ))}
          </span>
          <PhotoArrows index={index} count={photos.length} onMove={(dir) => slide(track.current, index, dir)} />
        </>
      )}
      {viewing !== null && (
        <PhotoModal
          photos={photos.map((p, i) => ({
            id: p.id,
            url: p.url,
            alt: many ? `배식 사진 ${i + 1}/${photos.length}` : '배식 사진',
            title: meal ? `오늘의 ${MEAL_LABEL[meal.meal_type]}` : '배식 사진',
            sub: p.at ? `업데이트 ${hhmmOf(p.at)}` : undefined,
          }))}
          start={viewing}
          ratio="3 / 4"
          maxWidth={720}
          onClose={close}
        />
      )}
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

/** 교수회관처럼 메뉴가 많은 식당: 옆으로 넘기는 메뉴 카드. 고정 메뉴 사진이 있으면 카드 바탕에 깐다 */
export function MenuCards({ items }: { items: MenuItem[] }) {
  return (
    <div className="menu-cards">
      {items.map((i) => (
        <div key={i.id} className={`menu-card${i.sold_out ? ' menu-card--soldout' : ''}`}>
          {fixedPhotoOf(i) && <img className="menu-card__img" src={fixedPhotoOf(i)} alt="" loading="lazy" decoding="async" />}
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


