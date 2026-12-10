import { useState } from 'react';
import { Link } from 'react-router-dom';
import { mealNow, partOfDay, statusAt, statusText } from '../api/status';
import { dateLabel, kstDate } from '../api/time';
import { MEAL_LABEL, type Cafeteria, type CafeteriaMenus, type Meal } from '../api/types';
import { Icon } from '../components/icons';
import { TabBar, TopBar } from '../components/ui';
import { chatRemaining, STUDENT_TABS, useMenus } from './data';
import { InlineMenu, MealPhoto, MenuCards, Notices } from './parts';

/** 카드에 보여줄 끼니: 지금 시각의 끼니, 그 끼니 메뉴가 없으면 메뉴가 있는 첫 끼니 */
function cardMeal(c: Cafeteria, menus: CafeteriaMenus | undefined): Meal | undefined {
  const want = mealNow(c.meal_types);
  return menus?.meals.find((m) => m.meal_type === want) ?? menus?.meals.find((m) => m.items.length);
}

/** S1 학생 홈: 지금 운영 중인 식당(또는 전체)의 오늘 메뉴 */
export default function HomePage() {
  const data = useMenus({});
  const [all, setAll] = useState(false);

  const rows = (data?.cafeterias ?? []).map((c) => ({ c, menus: data?.days[0]?.cafeterias.find((m) => m.id === c.id) }));
  const shown = all ? rows : rows.filter((r) => statusAt(r.c) === 'open');

  return (
    <div className="screen">
      <TopBar brand meta={`${dateLabel(kstDate())} ${partOfDay()}`} />
      <div className="screen__body screen__body--tight">
        <div style={{ paddingBottom: 12 }}>
          <Link to="/ask" className="ask-entry">
            <Icon name="message" />
            <span>JBOB에게 물어보기</span>
            <span className="ask-entry__count">오늘 {chatRemaining()}번</span>
          </Link>
        </div>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={!all} onClick={() => setAll(false)}>
            지금 운영 중
          </button>
          <button type="button" className="chip" aria-pressed={all} onClick={() => setAll(true)}>
            전체
          </button>
        </div>

        {data?.error && <p className="empty">메뉴를 불러오지 못했어요. 잠시 뒤 다시 열어주세요.</p>}

        {data && !data.error && shown.length === 0 ? (
          <>
            <div className="empty-hero">
              <p className="empty-hero__title">지금 운영 중인 식당이 없어요</p>
              <p className="empty-hero__sub">오늘 메뉴는 아래에서 볼 수 있어요</p>
            </div>
            {rows.map(({ c, menus }) => (
              <ClosedRow key={c.id} c={c} meal={cardMeal(c, menus)} />
            ))}
          </>
        ) : (
          <div style={{ paddingTop: 4 }}>
            {shown.map(({ c, menus }) => (
              <CafeCard key={c.id} c={c} meal={cardMeal(c, menus)} />
            ))}
          </div>
        )}
      </div>
      <TabBar tabs={STUDENT_TABS} />
    </div>
  );
}

function CafeTitle({ c, meal }: { c: Cafeteria; meal: Meal | undefined }) {
  const open = statusAt(c) === 'open';
  return (
    <div className="cafe-title">
      <span className="cafe-title__name">{c.name}</span>
      <span className={`cafe-title__status${open ? '' : ' cafe-title__status--closed'}`}>
        {open && meal ? `${MEAL_LABEL[meal.meal_type]} ` : ''}
        {statusText(c)}
      </span>
    </div>
  );
}

function CafeCard({ c, meal }: { c: Cafeteria; meal: Meal | undefined }) {
  const to = `/cafeterias/${c.id}${meal ? `?meal=${meal.meal_type}` : ''}`;
  return (
    <Link to={to} className="cafe-card">
      {c.menu_fixed ? (
        meal && <MenuCards items={meal.items} />
      ) : (
        <MealPhoto meal={meal} className="cafe-card__photo" />
      )}
      <CafeTitle c={c} meal={meal} />
      <Notices meal={meal} />
      {!c.menu_fixed && (meal?.items.length ? <InlineMenu items={meal.items} /> : <p className="sub">오늘 메뉴가 아직 없어요</p>)}
    </Link>
  );
}

/** S1-2 운영 중인 식당이 없을 때 한 줄씩 */
function ClosedRow({ c, meal }: { c: Cafeteria; meal: Meal | undefined }) {
  const names = meal?.items.map((i) => i.name) ?? [];
  const summary = names.length > 3 ? `${names.slice(0, 3).join(', ')} 외 ${names.length - 3}` : names.join(', ');
  return (
    <Link to={`/cafeterias/${c.id}`} className="cafe-row">
      <span className="cafe-row__top">
        <span className="cafe-title__name">{c.name}</span>
        <span className="cafe-row__right">{statusText(c)}</span>
      </span>
      <span className="cafe-row__menu" style={{ display: 'block' }}>
        {summary || '오늘 메뉴가 아직 없어요'}
      </span>
    </Link>
  );
}
