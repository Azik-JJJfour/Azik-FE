import { useState } from 'react';
import { mealNow, statusAt } from '../api/status';
import { addDays, isoWeekday, kstDate } from '../api/time';
import { MEAL_LABEL, type Cafeteria } from '../api/types';
import { menusOf, useMenus } from './data';

const DOW = ['월', '화', '수', '목', '금', '토', '일'];

/** 이번 주(월~일) 날짜 줄과 고른 날의 끼니별 메뉴 */
export default function WeekView({ cafeteria }: { cafeteria: Cafeteria }) {
  const today = kstDate();
  const monday = addDays(today, 1 - isoWeekday(today));
  const days = DOW.map((_, i) => addDays(monday, i));
  const [picked, setPicked] = useState(today);
  const data = useMenus({ from: monday, to: days[6], cafeteria_id: cafeteria.id });

  const off = (d: string) => !cafeteria.open_weekdays.includes(isoWeekday(d));
  const day = data?.days.find((d) => d.date === picked);
  const meals = menusOf(day ? [day] : undefined, cafeteria.id)?.meals.filter((m) => m.items.length) ?? [];
  const nowMeal = picked === today && statusAt(cafeteria) === 'open' ? mealNow(cafeteria.meal_types) : null;

  return (
    <>
      <div className="week" role="group" aria-label="이번 주 날짜">
        {days.map((d, i) => (
          <button
            key={d}
            type="button"
            className={`week__day${off(d) ? ' week__day--off' : ''}`}
            aria-pressed={d === picked}
            onClick={() => setPicked(d)}
          >
            {DOW[i]}
            <span className="week__date">{Number(d.slice(8))}</span>
            <span className={`week__mark ${d === today ? 'week__mark--today' : 'week__mark--off'}`}>
              {d === today ? '오늘' : off(d) ? '휴무' : ''}
            </span>
          </button>
        ))}
      </div>

      <div style={{ paddingTop: 16 }}>
        {data && off(picked) && <p className="empty">쉬는 날이에요</p>}
        {data && !off(picked) && meals.length === 0 && <p className="empty">아직 올라온 메뉴가 없어요</p>}
        {meals.map((m) => (
          <div key={m.meal_type} className="week-meal">
            <div className="week-meal__head">
              {MEAL_LABEL[m.meal_type]}
              {m.meal_type === nowMeal && <span className="badge-now">지금</span>}
            </div>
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
