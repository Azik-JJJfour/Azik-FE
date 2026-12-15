import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { noticesOf } from '../api/status';
import { hhmmOf } from '../api/time';
import type { Meal, MenuItem, Photo } from '../api/types';
import { Icon } from '../components/icons';

/** 대표 사진이 맨 앞. 예전 서버처럼 photos 가 없으면 대표 사진 한 장으로 */
const photosOf = (meal: Meal | undefined): Photo[] =>
  meal?.photos?.length ? meal.photos : meal?.photo_url ? [{ id: 0, url: meal.photo_url, at: meal.photo_uploaded_at ?? '' }] : [];

/** 사진 줄을 from 번째에서 옆 장으로 넘긴다 (dir 1 다음, -1 이전) */
const slide = (t: HTMLDivElement | null, from: number, dir: 1 | -1) => t?.scrollTo({ left: (from + dir) * t.clientWidth, behavior: 'smooth' });

/** 사진 양옆 화살표. 끝 장에서는 없애지 않고 흐리게 둔다 (없애면 연달아 누르다 뒤의 사진이 눌린다) */
function PhotoArrows({ index, count, onMove }: { index: number; count: number; onMove: (dir: 1 | -1) => void }) {
  return (
    <>
      <button type="button" className="photo-arrow photo-arrow--prev" aria-label="이전 사진" disabled={index <= 0} onClick={() => onMove(-1)}>
        <Icon name="back" />
      </button>
      <button type="button" className="photo-arrow photo-arrow--next" aria-label="다음 사진" disabled={index >= count - 1} onClick={() => onMove(1)}>
        <Icon name="back" />
      </button>
    </>
  );
}

/**
 * 배식 사진. 없으면 메뉴가 밀리지 않게 한 줄 높이의 회색 자리에 안내 문구.
 * swipe 면 (식당 상세) 여러 장을 옆으로 밀거나 화살표로 넘겨 보고, 누르면 잘리지 않은 사진을 화면 가득 띄운다.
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
      {viewing !== null && <PhotoViewer photos={photos} start={viewing} onClose={close} />}
    </div>
  );
}

/** 크게 보기에서 누른 곳이 사진 밖인지. img 는 화면을 다 차지하고 사진은 그 가운데에 맞춰 그려져서, 그려진 크기를 구해 견준다 */
function isOutsidePhoto(e: MouseEvent) {
  const el = e.target as Element;
  if (el.closest('button')) return false;
  if (!(el instanceof HTMLImageElement)) return true;
  const box = el.getBoundingClientRect();
  const scale = Math.min(box.width / el.naturalWidth, box.height / el.naturalHeight);
  const inside =
    Math.abs(e.clientX - (box.left + box.width / 2)) <= (el.naturalWidth * scale) / 2 &&
    Math.abs(e.clientY - (box.top + box.height / 2)) <= (el.naturalHeight * scale) / 2;
  return !inside;
}

/** 배식 사진 크게 보기: 화면 가득 잘리지 않게 띄우고, 여러 장이면 옆으로 밀거나 화살표로 넘긴다. 닫기 버튼, 사진 밖, Esc 로 닫는다.
 * 넓은 화면의 사진 칸(sticky) 안에 그리면 위아래 메뉴 밑에 깔려서 body 에 바로 붙인다 */
function PhotoViewer({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: (at: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  // Esc 로 닫을 때 쓰는 최신 값
  const last = useRef({ index, onClose });
  useEffect(() => {
    last.current = { index, onClose };
  });

  useLayoutEffect(() => {
    if (track.current) track.current.scrollLeft = start * track.current.clientWidth;
  }, [start]);

  // 뒤 화면이 같이 밀리지 않게 막고, 닫으면 누른 사진 버튼으로 초점을 돌려준다
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') last.current.onClose(last.current.index);
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') slide(track.current, last.current.index, e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);

  const at = photos[index]?.at;
  return createPortal(
    <div
      className="viewer"
      role="dialog"
      aria-modal="true"
      aria-label="배식 사진 크게 보기"
      onClick={(e) => isOutsidePhoto(e.nativeEvent) && onClose(index)}
    >
      <div className="viewer__bar">
        <p className="viewer__info">
          {photos.length > 1 && (
            <b>
              {index + 1}/{photos.length}
            </b>
          )}
          {at && <span>업데이트 {hhmmOf(at)}</span>}
        </p>
        <button type="button" className="viewer__close" aria-label="닫기" autoFocus onClick={() => onClose(index)}>
          <Icon name="close" />
        </button>
      </div>
      <div
        ref={track}
        className="viewer__track"
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {photos.map((p, i) => (
          <div key={p.id} className="viewer__slide">
            <img src={p.url} alt={photos.length > 1 ? `배식 사진 ${i + 1}/${photos.length}` : '배식 사진'} />
          </div>
        ))}
      </div>
      {photos.length > 1 && <PhotoArrows index={index} count={photos.length} onMove={(dir) => slide(track.current, index, dir)} />}
    </div>,
    document.body,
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


