import { useState } from 'react';
import { hoursOf, hoursText, mealState } from '../api/status';
import { addDays, isoWeekday, kstDate } from '../api/time';
import { MEAL_LABEL, type Cafeteria } from '../api/types';
import { menusOf, useMenus } from './data';

const DOW = ['월', '화', '수', '목', '금', '토', '일'];

/** 이번 주(월~일) 날짜 줄과 고른 날의 끼니별 메뉴 */
export default function WeekView({ cafeteria }: { cafeteria: Cafeteria }) {
  const today = kstDate();
  const monday = addDays(today, 1 - isoWeekday(today));
  const days = DOW.map((_, i) => addDays(monday, i));
  // 그 요일에 하는 끼니가 하나도 없으면 휴무 (운영 시간이 없으면 운영 요일로)
  const off = (d: string) =>
    cafeteria.meal_hours?.length
      ? !cafeteria.meal_hours.some((h) => h.weekdays.includes(isoWeekday(d)))
      : !cafeteria.open_weekdays.includes(isoWeekday(d));
  // 오늘이 쉬는 날이면 이번 주에서 여는 첫날을 먼저 보여준다
  const [picked, setPicked] = useState(() => (off(today) ? (days.find((d) => !off(d)) ?? today) : today));
  const data = useMenus({ from: monday, to: days[6], cafeteria_id: cafeteria.id });

  const day = data?.days.find((d) => d.date === picked);
  const meals = menusOf(day ? [day] : undefined, cafeteria.id)?.meals.filter((m) => m.items.length || m.note) ?? [];

  return (
    <>
      <div className="week" role="group" aria-label="이번 주 날짜">
        {days.map((d, i) => (
          <button
            key={d}
            type="button"
            className={`week__day${d === today ? ' week__day--today' : ''}`}
            aria-pressed={d === picked}
            aria-current={d === today ? 'date' : undefined}
            aria-label={off(d) ? `${DOW[i]}요일 휴무` : undefined}
            disabled={off(d)}
            onClick={() => setPicked(d)}
          >
            {DOW[i]}
            <span className="week__date">{Number(d.slice(8))}</span>
          </button>
        ))}
      </div>

      <div style={{ paddingTop: 16 }}>
        {data && meals.length === 0 && <p className="empty">아직 올라온 메뉴가 없어요</p>}
        {meals.map((m) => (
          <div key={m.meal_type} className="week-meal">
            <div className="week-meal__head">
              {MEAL_LABEL[m.meal_type]}
              {picked === today && mealState(cafeteria, m.meal_type) === 'open' && <span className="badge-now">지금</span>}
              <span className="week-meal__hours">{hoursText(hoursOf(cafeteria, m.meal_type, picked))}</span>
            </div>
            {m.note && <p className="notice">{m.note}</p>}
            <div className="item-chips">
              {m.items.map((i) => (
                <span key={i.id} className={`item-chip${i.sold_out ? ' is-soldout' : ''}`}>
                  {i.name}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
