import { Fragment, useRef, useState, type ReactNode } from 'react';
import { closedHoursText, noticesOf } from '../api/status';
import { hhmmOf } from '../api/time';
import { mealWord, type Cafeteria, type Meal, type MenuItem, type Photo } from '../api/types';
import { Icon } from '../components/icons';
import { ClosedJebap, Jebap } from '../components/Jebap';
import { lang, t, tr } from '../lib/i18n';
import { splitBasic } from './data';
import { FIXED_COVER, fixedPhotoOf } from './fixedPhotos';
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
      {/* 지금 보고 있는 사진이 올라온 시각: 카메라 아이콘 + 시각 (화면 읽기 프로그램에는 '업데이트 16:53') */}
      {at && (
        <span className="photo__time">
          <Icon name="camera" />
          <span aria-hidden="true">{hhmmOf(at)}</span>
          <span className="sr-only">{t('업데이트 {time}', { time: hhmmOf(at) })}</span>
        </span>
      )}
      {many && (
        <>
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
            title: meal ? t('오늘의 {meal}', { meal: mealWord(meal.meal_type) }) : t('배식 사진'),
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
export function Notices({ meal, time = true }: { meal: Meal | undefined; time?: boolean }) {
  const list = noticesOf(meal);
  if (!list.length && !meal?.note) return null;
  return (
    <div className="notices">
      {/* 식당이 적은 짧은 안내(미운영, 50개 한정)는 공지 상자 없이 글자로만 */}
      {meal?.note && <p className="meal-note">{tr(meal.note, meal.note_tr)}</p>}
      {list.map((n) => (
        <p key={n.key} className="notice">
          {/* 올라온 시각은 식당 상세에서만 (홈 카드는 무엇이 품절인지만 짧게) */}
          {time && <b>{n.time}</b>}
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
 * 홈 카드의 "간짜장, 짬뽕국, 탕수육, 단무지" 한 줄 메뉴. 메인 메뉴가 앞에 굵게, 기본 반찬은 그 아래 회색 한 줄. 품절 표시는 하지 않는다 (배지가 붙으면 줄이 끊겨 헷갈린다. 품절은 식당 상세에서)
 * 다른 언어로 볼 때는 번역 이름 옆에 한국어 읽는 법을 붙인다 "Steamed Rice (Baengmibap)" (식당에서 말할 수 있게)
 */
export function InlineMenu({ items }: { items: MenuItem[] }) {
  const { main, basic } = splitBasic(items);
  const line = (list: MenuItem[]) =>
    list.map((i, idx) => (
      <Fragment key={i.id}>
        <span>
          {tr(i.name, i.name_tr)}
          {romanOf(i) && <small className="inline-menu__roman"> ({romanOf(i)})</small>}
          {idx < list.length - 1 ? (lang() === 'zh' || lang() === 'ja' ? '、' : ',') : ''}
        </span>
      </Fragment>
    ));
  return (
    <>
      <p className={`inline-menu${basic.length ? ' inline-menu--main' : ''}`}>{line(main)}</p>
      {/* 메인은 굵게, 밥·김치 같은 기본 반찬은 그 아래 회색 한 줄로 (글자 크기·간격은 같게) */}
      {basic.length > 0 && <p className="inline-menu inline-menu--basic">{line(basic)}</p>}
    </>
  );
}

/**
 * 교수회관처럼 메뉴가 많은 식당: 옆으로 넘기는 메뉴 카드. 고정 메뉴 사진이 있으면 사진만 보여 준다. 대표 사진 메뉴가 맨 앞
 * (메뉴 이름은 카드 아래 한 줄에 이미 있다). 사진이 없는 메뉴만 이름을 쓴다
 */
export function MenuCards({ items }: { items: MenuItem[] }) {
  // 대표 사진(FIXED_COVER) 메뉴를 맨 앞으로, 나머지는 메뉴판 순서 그대로
  const list = [...items].sort((a, b) => Number(b.name === FIXED_COVER) - Number(a.name === FIXED_COVER));
  return (
    <div className="menu-cards">
      {list.map((i) => {
        const photo = fixedPhotoOf(i);
        return (
          <div key={i.id} className="menu-card">
            {photo ? <img className="menu-card__img" src={photo} alt={tr(i.name, i.name_tr)} loading="lazy" decoding="async" /> : <span>{tr(i.name, i.name_tr)}</span>}
          </div>
        );
      })}
    </div>
  );
}

/** 쉬는 날 안내 아래에 지금 시간대 끼니가 언제 하는지 한 줄 ("평일 점심 10:30~15:00") */
function ClosedHours({ cafeteria }: { cafeteria: Cafeteria }) {
  const text = closedHoursText(cafeteria);
  return text ? <p className="closed-hours">{text}</p> : null;
}

/**
 * 메뉴가 없을 때 빈 화면 대신 보여주는 그림과 안내. small 은 홈 카드용 가로형.
 * 화면 한 칸을 차지할 때(식당 상세, 주간 메뉴)는 쉬는 날·메뉴 없는 날 모두 같은 자리(세로 가운데)와 같은 글 위계:
 * 안내를 굵게, 쉬는 날이면 그 아래 여는 요일·시간을 작게. label 은 다른 문구를 쓸 때 ('쉬는 날이에요', '아직 올라온 메뉴가 없어요')
 */
export function EmptyMenu({ closed, small, cafeteria, label }: { closed: boolean; small?: boolean; cafeteria?: Cafeteria; label?: string }) {
  const hours = closed && !small && cafeteria;
  return (
    <div className={`empty-menu${small ? ' empty-menu--small' : ' empty-menu--page'}`}>
      {/* 쉬는 날은 점선만 남은 제밥이, 메뉴 준비 중이면 주간 메뉴의 '메뉴 없는 날'과 같은 눈 감은 요리사 제밥이 */}
      {closed ? <ClosedJebap /> : <Jebap sad />}
      <p className="empty-menu__title">{label ?? t(closed ? '오늘은 쉬는 날이에요' : '메뉴 준비 중이에요')}</p>
      {hours && <ClosedHours cafeteria={cafeteria} />}
    </div>
  );
}



/**
 * 메뉴 이름. 다른 언어로 볼 때는 번역 이름 아래에 한국어 읽는 법(식당에서 말할 수 있게)과 어떤 음식인지 설명을 한 줄씩 작게 붙인다
 * (한글 원문은 외국인이 읽지 못하므로 붙이지 않는다). 읽는 법을 이름 옆 괄호에 두면 길 때 중간에서 끊겨서 줄을 따로 쓴다.
 * 번역이 아직 없으면 한국어만
 */
export function MenuName({ item, soldOutClass, children }: { item: MenuItem; soldOutClass: string; children?: ReactNode }) {
  const roman = romanOf(item);
  const description = lang() !== 'ko' && item.name_tr ? item.description : null;
  return (
    <>
      <span className={item.sold_out ? soldOutClass : undefined}>{tr(item.name, item.name_tr)}</span>
      {children}
      {roman && <small className="menu-name__sub" lang="ko-Latn">{roman}</small>}
      {description && <small className="menu-name__sub" lang={lang()}>{description}</small>}
    </>
  );
}

/** 다른 언어로 볼 때 메뉴 아래에 붙이는 'AI 번역' 안내 */
export const AiTranslatedNote = () => (lang() === 'ko' ? null : <p className="ai-note">{t('AI가 번역했어요. 실제와 다를 수 있어요')}</p>);
