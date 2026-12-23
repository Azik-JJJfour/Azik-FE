import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { closedOn } from '../api/closures';
import { hoursOf, hoursText, mealState } from '../api/status';
import { addDays, dateLabel, isoWeekday, kstDate } from '../api/time';
import { mealWord, type Cafeteria, type Meal, type MealType } from '../api/types';
import { DayStrip } from '../components/DayStrip';
import { MealIcon } from '../components/MealIcon';
import { t, tr } from '../lib/i18n';
import { menusOf, splitBasic, twoWeeks, useMenus } from './data';
import { AiTranslatedNote, EmptyMenu, MenuName, SoldOutBadge } from './parts';

/**
 * 넓은 화면의 세 칸. 간편식은 조식과 같은 시간이라 한 칸에 위아래로 둔다 (아침·점심·저녁).
 * 백두관은 아침이 없어 정식·일품·석식이 한 칸씩이다
 */
const COLUMNS: MealType[][] = [['simple', 'breakfast'], ['lunch'], ['lunch2'], ['dinner']];
const MEAL_ORDER = COLUMNS.flat();

/** 이번 주·다음 주(월~일) 날짜 줄과 고른 날의 끼니별 메뉴. 날짜 줄은 좌우로 밀어 주를 넘긴다 */
export default function WeekView({ cafeteria }: { cafeteria: Cafeteria }) {
  const today = kstDate();
  const monday = addDays(today, 1 - isoWeekday(today));
  const days = Array.from({ length: 14 }, (_, i) => addDays(monday, i));
  // 휴무 안내(api/closures.ts)로 쉬는 날이거나, 그 요일에 하는 끼니가 하나도 없으면 휴무 (운영 시간이 없으면 운영 요일로)
  const off = (d: string) =>
    closedOn(cafeteria.name, d) ||
    (cafeteria.meal_hours?.length
      ? !cafeteria.meal_hours.some((h) => h.weekdays.includes(isoWeekday(d)))
      : !cafeteria.open_weekdays.includes(isoWeekday(d)));
  // 이번 주는 오늘(쉬는 날이어도 '쉬는 날'로 보여 준다), 다음 주는 여는 첫날
  const firstOf = (w: number) => (w === 1 ? (days.slice(7).find((d) => !off(d)) ?? days[7]) : today);
  const [picked, setPicked] = useState(today);
  const data = useMenus(twoWeeks()); // 모든 식당 두 주 치에서 이 식당만 쓴다 (앱을 열 때 미리 받아 둔다)
  const location = useLocation();

  const mealsOf = (date: string) => {
    const list = menusOf(data?.days.filter((d) => d.date === date), cafeteria.id)?.meals.filter((m) => m.items.length || m.note) ?? [];
    if (!list.length) return list;
    const closed = (meal_type: MealType): Meal => ({ meal_type, note: '미운영', note_tr: t('미운영'), notices: [], photo_url: null, photo_uploaded_at: null, items: [] });
    // 교수회관(메뉴가 정해진 식당)은 점심만 해도 조식·중식·석식 세 칸으로 보여 주고, 조식·석식은 '미운영'
    // 다른 식당도 그 요일에 하지 않는 끼니는 '미운영'으로 보여 준다 (1호관 토요일 아침·간편식 등)
    const skipped = cafeteria.menu_fixed
      ? (['breakfast', 'dinner'] as MealType[])
      : cafeteria.meal_types.filter((mt) => !hoursOf(cafeteria, mt, date));
    const shown = new Set(list.map((m) => m.meal_type));
    return [...list, ...skipped.filter((mt) => !shown.has(mt)).map(closed)].sort(
      (a, b) => MEAL_ORDER.indexOf(a.meal_type) - MEAL_ORDER.indexOf(b.meal_type),
    );
  };
  const meals = mealsOf(picked);

  /** 한 날의 끼니별 메뉴 (메뉴가 없으면 눈 감은 제밥이) */
  const dayView = (date: string) => {
    const list = mealsOf(date);
    // 쉬는 날도 누를 수 있고, 고르면 메뉴 대신 쉬는 날이라고 알린다
    if (off(date) && !list.length) {
      return (
        <EmptyMenu closed cafeteria={cafeteria} label={t(date === today ? '오늘은 쉬는 날이에요' : '쉬는 날이에요')} />
      );
    }
    if (!list.length) {
      return (
        <EmptyMenu closed={false} label={t('아직 올라온 메뉴가 없어요')} />
      );
    }
    return (
      <div className="week-cols">
        {COLUMNS.map((types) => list.filter((m) => types.includes(m.meal_type)))
          .filter((col) => col.length)
          .map((col) => (
            <div key={col[0].meal_type} className="week-col">
              {col.map((m) => {
                const now = date === today && mealState(cafeteria, m.meal_type) === 'open';
                const { main, basic } = splitBasic(m.items);
                const inner = (
                  <>
                    <div className="week-meal__head">
                      <MealIcon meal={m.meal_type} />
                    {mealWord(m.meal_type, cafeteria.meal_types)}
                      <span className="week-meal__hours">{hoursText(hoursOf(cafeteria, m.meal_type, date), false)}</span>
                    </div>
                    {hoursOf(cafeteria, m.meal_type, date)?.note && (
                      <p className="week-meal__note">{tr(hoursOf(cafeteria, m.meal_type, date)!.note, hoursOf(cafeteria, m.meal_type, date)!.note_tr)}</p>
                    )}
                    {m.note && <p className="meal-note">{tr(m.note, m.note_tr)}</p>}
                    {/* 메인 메뉴가 앞에 굵게, 밥·김치 같은 기본 반찬은 뒤에 회색으로 (분류가 없으면 메뉴판 순서 그대로) */}
                    <ul className="week-menu">
                      {[...main, ...basic].map((i) => (
                        <li key={i.id} className={basic.length ? (basic.includes(i) ? 'week-menu__basic' : 'week-menu__main') : undefined}>
                          <span className="week-menu__name">
                            {/* 품절은 식당 상세와 같은 배지를 이름 바로 옆에 */}
                            <MenuName item={i} soldOutClass="is-soldout">
                              {i.sold_out && (
                                <span className="row__badge">
                                  <SoldOutBadge />
                                </span>
                              )}
                            </MenuName>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                );
                const cls = `week-meal${now ? ' week-meal--now' : ''}`;
                // 오늘 끼니는 누르면 그 식당의 오늘 그 끼니 화면으로 (다른 날은 상세 화면이 없어 누를 수 없다. 메뉴 없는 '미운영' 칸도)
                return date === today && m.items.length > 0 ? (
                  <Link key={m.meal_type} to={`/cafeterias/${cafeteria.id}?meal=${m.meal_type}`} className={`${cls} week-meal--link`}>
                    {inner}
                  </Link>
                ) : (
                  <div key={m.meal_type} className={cls}>
                    {inner}
                  </div>
                );
              })}
            </div>
          ))}
      </div>
    );
  };

  return (
    <>
      <DayStrip
        days={days}
        today={today}
        picked={picked}
        onPick={setPicked}
        onWeek={(w) => setPicked(firstOf(w))}
        day={(d) => (off(d) ? { className: 'week__day--off', label: t('{date} 휴무', { date: dateLabel(d) }) } : {})}
      />

      <div style={{ paddingTop: 16 }}>
        {/* 넓은 화면: 두 주 치를 한 자리에 겹쳐 두고 고른 날만 보인다. 가장 긴 날에 높이가 맞춰져
            날짜를 바꿔도 아래 'AI 번역'·'메뉴가 실제와 달라요'가 움직이지 않는다 (폰에서는 고른 날만 그린다) */}
        {data && (
          <div className="week-stack">
            {days.map((d) => (
              <div key={d} className="week-stack__day" hidden={d !== picked} aria-hidden={d !== picked || undefined} inert={d !== picked}>
                {dayView(d)}
              </div>
            ))}
          </div>
        )}
        {data && (
          <div className="week-extra">
            {/* 'AI 번역'은 메뉴가 있을 때만. 넓은 화면은 메뉴 없는 날에도 자리만 남겨(안 보이게) 날짜를 바꿔도 아래 푸터가 움직이지 않는다 */}
            <div className={meals.length ? undefined : 'week-extra__ghost'} aria-hidden={!meals.length || undefined}>
              <AiTranslatedNote />
            </div>
            {/* 메뉴가 실제와 다를 때 신고: 메뉴 아래 오른쪽 끝에 깃발 + '신고'. 쉬는 날·메뉴 없는 날에도 ('실은 문 열었어요' 등) */}
            <Link
              className="report-row"
              aria-label={`${t('메뉴가 실제와 달라요')}, ${t('신고')}`}
              to={`/feedback?${new URLSearchParams({
                kind: 'bug',
                about: `${cafeteria.name} ${dateLabel(picked)} 메뉴`,
                back: location.pathname + location.search,
              })}`}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 21V4M5 4h11l-2 4 2 4H5" />
              </svg>
              {t('신고')}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
