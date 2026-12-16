import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { byCorner, hoursOf, mealNow, mealStatusText, statusText } from '../api/status';
import { mealName, type MealType } from '../api/types';
import { Icon } from '../components/icons';
import { Segmented, TabBar, TopBar } from '../components/ui';
import { isRated, menusOf, STUDENT_TABS, TODAY, useMenus } from './data';
import { fixedPhotoOf } from './fixedPhotos';
import { EmptyMenu, MealPhoto, Notices, SoldOutBadge } from './parts';
import { PhotoModal } from './PhotoModal';
import WeekView from './WeekView';

/** S2 식당 상세: 오늘(끼니별 사진·공지·메뉴)과 주간 메뉴. 메뉴가 늘 같은 식당(교수회관)은 오늘만 */
export default function CafeteriaPage() {
  const id = Number(useParams().id);
  const [params, setParams] = useSearchParams();
  const data = useMenus(TODAY); // 오늘 모든 식당 메뉴에서 이 식당만 쓴다 (홈에서 받아 둔 걸 바로 쓴다)
  const c = data?.cafeterias.find((x) => x.id === id);
  const menus = menusOf(data?.days, id);

  const tab = params.get('tab') === 'week' && !c?.menu_fixed ? 'week' : 'today';
  const q = params.get('meal') as MealType | null;
  const meals = menus?.meals ?? [];
  const mealType: MealType | undefined =
    (q && meals.some((m) => m.meal_type === q) ? q : undefined) ??
    (c && meals.find((m) => m.meal_type === mealNow(c))?.meal_type) ??
    meals[0]?.meal_type;
  const meal = meals.find((m) => m.meal_type === mealType);
  const [viewing, setViewing] = useState<number | null>(null); // 크게 보는 고정 메뉴 사진 순서
  const set = (k: string, v: string) => setParams((p) => ({ ...Object.fromEntries(p), [k]: v }), { replace: true });

  if (data && !c) {
    return (
      <div className="screen">
        <TopBar title="식당" backTo="/" />
        <p className="empty">없는 식당이에요.</p>
      </div>
    );
  }

  const status = c && mealType ? mealStatusText(c, mealType) : null;
  const price = c && mealType ? hoursOf(c, mealType)?.price_label : null;
  const rated = c && mealType && isRated(c.id, mealType);

  return (
    <div className="screen">
      {/* 교수회관처럼 위치가 이름과 같으면 한 번만 */}
      <TopBar title={c?.name ?? ''} backTo="/" meta={c?.location && c.location !== c.name ? c.location : undefined} />
      <div className="screen__body screen__body--tight screen__body--wide">
        {c && !c.menu_fixed && (
          <Segmented
            label="보기"
            value={tab}
            onChange={(v) => set('tab', v)}
            options={[
              { value: 'today', label: '오늘' },
              { value: 'week', label: '주간' },
            ]}
          />
        )}

        {c && tab === 'week' && <WeekView cafeteria={c} />}

        {c && tab === 'today' && (
          <>
            {meals.length > 1 && (
              <div className="chips" style={{ paddingTop: 16 }}>
                {meals.map((m) => (
                  <button
                    key={m.meal_type}
                    type="button"
                    className="chip"
                    aria-pressed={m.meal_type === mealType}
                    onClick={() => set('meal', m.meal_type)}
                  >
                    {mealName(m.meal_type, c?.meal_types)}
                    {m.items.some((i) => i.sold_out) && <SoldOutBadge />}
                  </button>
                ))}
              </div>
            )}
            {/* 넓은 화면에서는 사진을 왼쪽, 메뉴를 오른쪽에 나란히 둔다 (폰에서는 위아래 그대로) */}
            <div className="detail-grid">
              {!c.menu_fixed && (
                <div className="detail-grid__media" style={{ paddingTop: 16 }}>
                  <MealPhoto key={mealType} meal={meal} className="detail-photo" swipe />
                </div>
              )}
              <div>
                <div className="meta-row" style={{ paddingTop: 16 }}>
                  {status && <span className={status.open ? 'meta-row__open' : 'meta-row__closed'}>{status.text}</span>}
                  {price && <span className="meta-row__right">{price}</span>}
                </div>
                <div style={{ padding: '8px 0 4px' }}>
                  <Notices meal={meal} />
                </div>
                {data && !meal?.items.length && !meal?.note && <EmptyMenu closed={statusText(c) === '오늘 휴무'} />}
                {meal &&
                  byCorner(meal.items).map((g) => (
                    <div key={g.corner ?? '-'}>
                      {g.corner && <p className="section-label corner-label">{g.corner}</p>}
                      {g.items.map((i) => (
                        <div key={i.id} className="row">
                          {fixedPhotoOf(i) && (
                            <button
                              type="button"
                              className={`row__thumb${i.sold_out ? ' row__thumb--soldout' : ''}`}
                              aria-label={`${i.name} 사진 크게 보기`}
                              onClick={() => setViewing(meal.items.filter((x) => fixedPhotoOf(x)).findIndex((x) => x.id === i.id))}
                            >
                              <img src={fixedPhotoOf(i)} alt="" loading="lazy" decoding="async" />
                            </button>
                          )}
                          <span className="row__name">
                            <span className={i.sold_out ? 'row__name--soldout' : undefined}>{i.name}</span>
                            {i.sold_out && (
                              <span className="row__badge">
                                <SoldOutBadge />
                              </span>
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                {(c.directions || !!c.info?.length) && (
                  <div className="cafe-info">
                    {c.directions && (
                      <p>
                        <b>찾아오는 길</b> {c.directions}
                      </p>
                    )}
                    {!!c.info?.length && (
                      <>
                        <b>이용 안내</b>
                        <ul>
                          {c.info.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {viewing !== null && meal && (
        <PhotoModal
          photos={meal.items.flatMap((i) => {
            const url = fixedPhotoOf(i);
            return url ? [{ id: i.id, url, alt: `${i.name} 예시 사진`, title: i.name, sub: '예시 사진' }] : [];
          })}
          start={viewing}
          ratio="4 / 3"
          maxWidth={550}
          onClose={() => setViewing(null)}
        />
      )}
      {c && tab === 'today' && !!meal?.items.length && mealType && (
        <div className="bottom-cta">
          <Link
            to={`/cafeterias/${c.id}/rate?meal=${mealType}`}
            className={`btn ${rated ? 'btn--outline' : 'btn--primary'}`}
          >
            {rated ? (
              <>
                <Icon name="check" />
                평가 남김, 수정하기
              </>
            ) : (
              `오늘 ${mealName(mealType, c?.meal_types)} 평가하기`
            )}
          </Link>
        </div>
      )}
      <TabBar tabs={STUDENT_TABS} wideOnly />
    </div>
  );
}
