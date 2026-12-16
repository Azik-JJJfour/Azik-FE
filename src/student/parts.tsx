import { Fragment, useRef, useState, type ReactNode } from 'react';
import { noticesOf } from '../api/status';
import { hhmmOf } from '../api/time';
import { MEAL_LABEL, type Meal, type MenuItem, type Photo } from '../api/types';
import { Jebap } from '../components/Jebap';
import { lang, t, tr } from '../lib/i18n';
import { fixedPhotoOf } from './fixedPhotos';
import { PhotoArrows, PhotoModal } from './PhotoModal';

/** 대표 사진이 맨 앞. 예전 서버처럼 photos 가 없으면 대표 사진 한 장으로 */
const photosOf = (meal: Meal | undefined): Photo[] =>
  meal?.photos?.length ? meal.photos : meal?.photo_url ? [{ id: 0, url: meal.photo_url, at: meal.photo_uploaded_at ?? '' }] : [];

/** 사진 줄을 from 번째에서 옆 장으로 넘긴다 (dir 1 다음, -1 이전) */
const slide = (t: HTMLDivElement | null, from: number, dir: 1 | -1) => t?.scrollTo({ left: (from + dir) * t.clientWidth, behavior: 'smooth' });

/**
 * 배식 사진. 없으면 사진과 같은 크기(4:3)의 회색 자리에 제밥이 그림과 안내 문구.
 * swipe 면 (식당 상세) 여러 장을 옆으로 밀거나 화살표로 넘겨 보고, 누르면 잘리지 않은 사진을 모달로 크게 띄운다.
 * 아니면 대표 사진 한 장만 보여준다 (홈 카드는 눌러서 들어가야 하므로)
 */
export function MealPhoto({ meal, className, swipe }: { meal: Meal | undefined; className: string; swipe?: boolean }) {
  const photos = photosOf(meal);
  const [index, setIndex] = useState(0);
  const [viewing, setViewing] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  if (!photos.length) {
    // 식당 상세(큰 칸)는 요리사 모자를 쓴 제밥이, 홈 카드는 제밥이
    return (
      <div className={`photo photo--empty ${className}`}>
        <Jebap chef={swipe} />
        <span>{t('아직 사진이 올라오지 않았어요')}</span>
      </div>
    );
  }
  if (!swipe) {
    return (
      <div className={`photo ${className}`}>
        <img src={photos[0].url} alt={t('배식 사진')} loading="lazy" decoding="async" />
        {photos[0].at && <span className="photo__badge">{t('업데이트 {time}', { time: hhmmOf(photos[0].at) })}</span>}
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
        aria-label={many ? t('배식 사진 {n}장, 옆으로 밀어서 넘기기', { n: photos.length }) : t('배식 사진')}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {photos.map((p, i) => (
          <button key={p.id} type="button" className="photo-swipe__item" onClick={() => setViewing(i)}>
            <img src={p.url} alt={many ? t('배식 사진 {i}, 크게 보기', { i: i + 1 }) : t('배식 사진, 크게 보기')} loading={i ? 'lazy' : undefined} decoding="async" />
          </button>
        ))}
      </div>
      {at && <span className="photo__badge">{t('업데이트 {time}', { time: hhmmOf(at) })}</span>}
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
            alt: many ? t('배식 사진 {i}/{n}', { i: i + 1, n: photos.length }) : t('배식 사진'),
            title: meal ? t('오늘의 {meal}', { meal: t(MEAL_LABEL[meal.meal_type]) }) : t('배식 사진'),
            sub: p.at ? t('업데이트 {time}', { time: hhmmOf(p.at) }) : undefined,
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
      {meal?.note && <p className="notice">{tr(meal.note, meal.note_tr)}</p>}
      {list.map((n) => (
        <p key={n.key} className="notice">
          <b>{n.time}</b>
          {n.text}
        </p>
      ))}
    </div>
  );
}

/** 다른 언어로 볼 때 붙일 한국어 읽는 법. 번역 이름과 같으면 (Ganjjajang (Ganjjajang)) 붙이지 않는다 */
const romanOf = (i: MenuItem) =>
  lang() !== 'ko' && i.name_tr && i.name_roman && i.name_roman.toLowerCase() !== i.name_tr.toLowerCase() ? i.name_roman : null;

export const SoldOutBadge = () => <span className="badge-soldout">{t('품절')}</span>;

/**
 * "간짜장, 짬뽕국, ~~탕수육~~ [품절] 단무지" 한 줄 메뉴.
 * 다른 언어로 볼 때는 번역 이름 옆에 한국어 읽는 법을 붙인다 "Steamed Rice (Baengmibap)" (식당에서 말할 수 있게)
 */
export function InlineMenu({ items }: { items: MenuItem[] }) {
  return (
    <p className="inline-menu">
      {items.map((i, idx) => (
        <Fragment key={i.id}>
          <span className={i.sold_out ? 'is-soldout' : undefined}>
            {tr(i.name, i.name_tr)}
            {romanOf(i) && <small className="inline-menu__roman"> ({romanOf(i)})</small>}
            {!i.sold_out && idx < items.length - 1 ? (lang() === 'zh' || lang() === 'ja' ? '、' : ',') : ''}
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
          {i.sold_out && <span className="badge-soldout badge-soldout--solid">{t('품절')}</span>}
          <span>{tr(i.name, i.name_tr)}</span>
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
        <p className="empty-menu__title">{t(closed ? '오늘은 쉬는 날이에요' : '메뉴 준비 중이에요')}</p>
        <p className="empty-menu__sub">{t(closed ? '다음 운영일에 다시 찾아와 주세요' : '식당에서 메뉴를 올리면 바로 보여요')}</p>
      </div>
    </div>
  );
}



/**
 * 메뉴 이름. 다른 언어로 볼 때는 번역 이름 아래에 한국어 읽는 법과 어떤 음식인지 한 줄을 작게 붙인다
 * (한글 원문은 외국인이 읽지 못하므로 붙이지 않는다). 번역이 아직 없으면 한국어만
 */
export function MenuName({ item, soldOutClass, children }: { item: MenuItem; soldOutClass: string; children?: ReactNode }) {
  const roman = romanOf(item);
  const description = lang() !== 'ko' && item.name_tr ? item.description : null;
  return (
    <>
      <span className={item.sold_out ? soldOutClass : undefined}>{tr(item.name, item.name_tr)}</span>
      {children}
      {(roman || description) && (
        <small className="menu-name__sub">
          {roman && <span lang="ko-Latn">{roman}</span>}
          {roman && description && ' · '}
          {description && <span lang={lang()}>{description}</span>}
        </small>
      )}
    </>
  );
}

/** 다른 언어로 볼 때 메뉴 아래에 붙이는 'AI 번역' 안내 */
export const AiTranslatedNote = () => (lang() === 'ko' ? null : <p className="ai-note">{t('AI가 번역했어요. 실제와 다를 수 있어요')}</p>);
