import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { hoursOf, hoursText, mealState } from '../api/status';
import { addDays, dateLabel, isoWeekday, kstDate } from '../api/time';
import { mealName, type Cafeteria, type MealType } from '../api/types';
import { DayStrip } from '../components/DayStrip';
import { Jebap } from '../components/Jebap';
import { t, tr } from '../lib/i18n';
import { menusOf, twoWeeks, useMenus } from './data';
import { AiTranslatedNote, MenuName } from './parts';

/**
 * 넓은 화면의 세 칸. 간편식은 조식과 같은 시간이라 한 칸에 위아래로 둔다 (아침·점심·저녁).
 * 백두관은 아침이 없어 정식·일품·석식이 한 칸씩이다
 */
const COLUMNS: MealType[][] = [['simple', 'breakfast'], ['lunch'], ['lunch2'], ['dinner']];

/** 이번 주·다음 주(월~일) 날짜 줄과 고른 날의 끼니별 메뉴. 날짜 줄은 좌우로 밀어 주를 넘긴다 */
export default function WeekView({ cafeteria }: { cafeteria: Cafeteria }) {
  const today = kstDate();
  const monday = addDays(today, 1 - isoWeekday(today));
  const days = Array.from({ length: 14 }, (_, i) => addDays(monday, i));
  // 그 요일에 하는 끼니가 하나도 없으면 휴무 (운영 시간이 없으면 운영 요일로)
  const off = (d: string) =>
    cafeteria.meal_hours?.length
      ? !cafeteria.meal_hours.some((h) => h.weekdays.includes(isoWeekday(d)))
      : !cafeteria.open_weekdays.includes(isoWeekday(d));
  // 오늘이 쉬는 날이면 이번 주에서 여는 첫날을 먼저 보여준다
  const firstOf = (w: number) =>
    w === 1 ? (days.slice(7).find((d) => !off(d)) ?? days[7]) : off(today) ? (days.slice(0, 7).find((d) => !off(d)) ?? today) : today;
  const [picked, setPicked] = useState(() => firstOf(0));
  const data = useMenus(twoWeeks()); // 모든 식당 두 주 치에서 이 식당만 쓴다 (앱을 열 때 미리 받아 둔다)
  const location = useLocation();

  const day = data?.days.find((d) => d.date === picked);
  const meals = menusOf(day ? [day] : undefined, cafeteria.id)?.meals.filter((m) => m.items.length || m.note) ?? [];

  return (
    <>
      <DayStrip
        days={days}
        today={today}
        picked={picked}
        onPick={setPicked}
        onWeek={(w) => setPicked(firstOf(w))}
        day={(d) => (off(d) ? { disabled: true, label: t('{date} 휴무', { date: dateLabel(d) }) } : {})}
      />

      <div style={{ paddingTop: 16 }}>
        {data && meals.length === 0 && (
          <div className="empty empty--jebap">
            <Jebap sad />
            <p>{t('아직 올라온 메뉴가 없어요')}</p>
          </div>
        )}
        <div className="week-cols">
          {COLUMNS.map((types) => meals.filter((m) => types.includes(m.meal_type)))
            .filter((col) => col.length)
            .map((col) => (
              <div key={col[0].meal_type} className="week-col">
                {col.map((m) => (
                  <div key={m.meal_type} className="week-meal">
                    <div className="week-meal__head">
                      {mealName(m.meal_type, cafeteria.meal_types)}
                      {picked === today && mealState(cafeteria, m.meal_type) === 'open' && <span className="badge-now">{t('지금')}</span>}
                      <span className="week-meal__hours">{hoursText(hoursOf(cafeteria, m.meal_type, picked), false)}</span>
                    </div>
                    {hoursOf(cafeteria, m.meal_type, picked)?.note && (
                      <p className="week-meal__note">{tr(hoursOf(cafeteria, m.meal_type, picked)!.note, hoursOf(cafeteria, m.meal_type, picked)!.note_tr)}</p>
                    )}
                    {m.note && <p className="notice">{tr(m.note, m.note_tr)}</p>}
                    <ul className="week-menu">
                      {m.items.map((i) => (
                        <li key={i.id}>
                          <span className="week-menu__name">
                            <MenuName item={i} soldOutClass="is-soldout" />
                          </span>
                          {i.sold_out && <b>{t('품절')}</b>}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ))}
        </div>
        {meals.length > 0 && <AiTranslatedNote />}
        {meals.length > 0 && (
          <Link
            className="report-row"
            to={`/feedback?${new URLSearchParams({
              kind: 'bug',
              about: `${cafeteria.name} · ${dateLabel(picked)} 메뉴`,
              back: location.pathname + location.search,
            })}`}
          >
            {t('메뉴가 실제와 달라요')}
          </Link>
        )}
      </div>
    </>
  );
}
