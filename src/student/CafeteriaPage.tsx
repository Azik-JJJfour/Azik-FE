import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { byCorner, hoursOf, mealNow, mealStatusText, statusText } from '../api/status';
import { mealWord, type MealType } from '../api/types';
import { Icon } from '../components/icons';
import { LangPicker } from '../components/LangPicker';
import { Footer } from '../components/Footer';
import { MealIcon } from '../components/MealIcon';
import { Segmented, TabBar, TopBar } from '../components/ui';
import { isRated, menusOf, splitBasic, STUDENT_TABS, TODAY, useMenus } from './data';
import { fixedPhotoOf } from './fixedPhotos';
import { t, tr } from '../lib/i18n';
import { AiTranslatedNote, EmptyMenu, MealPhoto, MenuName, Notices, SoldOutBadge } from './parts';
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
  // 고른 끼니(지금 시간의 끼니, 홈에서 누른 끼니) 버튼이 옆으로 밀려 안 보이면 보이게 민다
  const mealChips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    mealChips.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [mealType, tab]);
  const set = (k: string, v: string) => setParams((p) => ({ ...Object.fromEntries(p), [k]: v }), { replace: true });

  if (data && !c) {
    return (
      <div className="screen">
        <TopBar title={t('식당')} backTo="/" />
        <p className="empty">{t('없는 식당이에요.')}</p>
      </div>
    );
  }

  const status = c && mealType ? mealStatusText(c, mealType) : null;
  const hours = c && mealType ? hoursOf(c, mealType) : undefined;
  const price = hours?.price_label ? tr(hours.price_label, hours.price_label_tr) : null;
  // 메뉴가 정해진 식당(교수회관)은 메뉴마다 값이 같아서 줄마다 기본 값만 적는다 ("8,000원 (잇츠미 조합원 7,000원)" → "8,000원").
  // 일본어·중국어 번역은 전각 괄호 '（'를 써서 둘 다 자른다
  const itemPrice = c?.menu_fixed && price ? price.split(/\s*[(（]/)[0] : null;
  const rated = c && mealType && isRated(c.id, mealType);

  return (
    <div className="screen">
      {/* 교수회관처럼 위치가 이름과 같으면 한 번만 */}
      <TopBar title={c ? tr(c.name, c.name_tr) : ''} backTo="/" meta={c?.location && c.location !== c.name ? tr(c.location, c.location_tr) : undefined} />
      <div className="screen__body screen__body--tight screen__body--wide">
        {c && !c.menu_fixed && (
          <Segmented
            label={t('보기')}
            value={tab}
            onChange={(v) => set('tab', v)}
            options={[
              { value: 'today', label: t('오늘') },
              { value: 'week', label: t('주간') },
            ]}
          />
        )}

        {c && tab === 'week' && <WeekView cafeteria={c} />}

        {c && tab === 'today' && (
          <>
            {meals.length > 1 && (
              // 번역하면 끼니 이름이 길어져서 줄을 바꾸지 않고 옆으로 밀어 본다 (주간 메뉴 식당 버튼과 같다)
              <div ref={mealChips} className="chips chips--meals chips--scroll" style={{ paddingTop: 16 }}>
                {meals.map((m) => (
                  <button
                    key={m.meal_type}
                    type="button"
                    // 품절은 칩에 표시하지 않는다 (칩을 누르면 아래 메뉴 목록에 취소선과 '품절'로 보인다)
                    className="chip"
                    aria-pressed={m.meal_type === mealType}
                    onClick={() => set('meal', m.meal_type)}
                  >
                    <MealIcon meal={m.meal_type} />
                    {mealWord(m.meal_type, c?.meal_types)}
                  </button>
                ))}
              </div>
            )}
            {/* 넓은 화면에서는 사진을 왼쪽, 메뉴를 오른쪽에 나란히 둔다 (폰에서는 위아래 그대로) */}
            <div className="detail-grid">
              {/* 메뉴도 사진도 없으면 사진 칸 없이 '메뉴 준비 중'만 보여 준다 */}
              {!c.menu_fixed && (meal?.items.length || meal?.note || meal?.photo_url || meal?.photos?.length) ? (
                <div className="detail-grid__media" style={{ paddingTop: 16 }}>
                  <MealPhoto key={mealType} meal={meal} className="detail-photo" swipe />
                </div>
              ) : null}
              <div>
                <div className="meta-row" style={{ paddingTop: 16 }}>
                  {status && <span className={status.open ? 'meta-row__open' : 'meta-row__closed'}>{status.text}</span>}
                  {price && <span className="meta-row__right">{price}</span>}
                </div>
                <div style={{ padding: '8px 0 4px' }}>
                  <Notices meal={meal} />
                </div>
                {data && !meal?.items.length && !meal?.note && <EmptyMenu closed={statusText(c) === t('오늘 휴무')} cafeteria={c} />}
                {meal &&
                  byCorner(meal.items).map((g) => ({ ...g, ...splitBasic(g.items) })).map((g) => (
                    <div key={g.corner ?? '-'}>
                      {g.corner && <p className="section-label corner-label corner-label--menu">{tr(g.corner, g.items[0].corner_tr)}</p>}
                      {/* 메인 메뉴가 앞에 굵게, 밥·김치 같은 기본 반찬은 뒤에 회색으로 (분류가 없으면 메뉴판 순서 그대로) */}
                      {[...g.main, ...g.basic].map((i) => (
                        <div key={i.id} className={`row row--plain${g.basic.length ? (g.basic.includes(i) ? ' row--basic' : ' row--main') : ''}`}>
                          {/* 메뉴 이름 아래에 가격, 사진은 오른쪽 */}
                          <span className="row__name">
                            <MenuName item={i} soldOutClass="row__name--soldout">
                              {i.sold_out && (
                                <span className="row__badge">
                                  <SoldOutBadge />
                                </span>
                              )}
                            </MenuName>
                            {itemPrice && <span className="row__price">{itemPrice}</span>}
                          </span>
                          {fixedPhotoOf(i) && (
                            <button
                              type="button"
                              className="row__thumb"
                              aria-label={t('{name} 사진 크게 보기', { name: tr(i.name, i.name_tr) })}
                              onClick={() => setViewing(meal.items.filter((x) => fixedPhotoOf(x)).findIndex((x) => x.id === i.id))}
                            >
                              <img src={fixedPhotoOf(i)} alt="" loading="lazy" decoding="async" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                {!!meal?.items.length && <AiTranslatedNote />}
              </div>
            </div>
            {/* 찾아오는 길·이용 안내: 사진·메뉴 아래에 전체 폭으로 (넓은 화면은 두 칸) */}
            {(c.directions || !!c.info?.length) && (
              <div className="cafe-info">
                {c.directions && (
                  <section>
                    <h2 className="cafe-info__title">{t('찾아오는 길')}</h2>
                    <p>{tr(c.directions, c.directions_tr)}</p>
                  </section>
                )}
                {!!c.info?.length && (
                  <section>
                    <h2 className="cafe-info__title">{t('이용 안내')}</h2>
                    <ul>
                      {c.info.map((line, n) => (
                        <li key={line}>{tr(line, c.info_tr?.[n])}</li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}
          </>
        )}
        <Footer />
      </div>

      {viewing !== null && meal && (
        <PhotoModal
          photos={meal.items.flatMap((i) => {
            const url = fixedPhotoOf(i);
            return url ? [{ id: i.id, url, alt: t('{name} 예시 사진', { name: tr(i.name, i.name_tr) }), title: tr(i.name, i.name_tr), sub: t('예시 사진') }] : [];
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
                {t('평가 남김, 수정하기')}
              </>
            ) : (
              t('오늘 {meal} 평가하기', { meal: mealWord(mealType, c?.meal_types) })
            )}
          </Link>
        </div>
      )}
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} wideOnly />
    </div>
  );
}
