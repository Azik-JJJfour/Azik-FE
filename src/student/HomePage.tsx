import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { hoursOf, mealNow, mealState, partOfDay, statusAt, statusText } from '../api/status';
import { dateLabel, kstDate } from '../api/time';
import { MEAL_LABEL, type Cafeteria, type CafeteriaMenus, type Meal } from '../api/types';
import { Icon } from '../components/icons';
import { TabBar, TopBar } from '../components/ui';
import { primeKeyboard } from '../lib/keyboard';
import { chatRemaining, STUDENT_TABS, useMenus } from './data';
import { EmptyMenu, InlineMenu, MealPhoto, MenuCards, Notices } from './parts';

/** 카드에 보여줄 끼니: 운영 시간으로 고른 지금 끼니, 그 끼니 메뉴가 없으면 메뉴가 있는 첫 끼니 */
function cardMeal(c: Cafeteria, menus: CafeteriaMenus | undefined): Meal | undefined {
  const want = menus?.meals.find((m) => m.meal_type === mealNow(c));
  if (want?.items.length) return want;
  // 간편식은 안내만 있고 조식은 파는 시간처럼, 지금 하는 다른 끼니에 메뉴가 있으면 그쪽을 보여준다
  const open = menus?.meals.find((m) => m.items.length && mealState(c, m.meal_type) === 'open');
  return open ?? want ?? menus?.meals.find((m) => m.items.length);
}

/** S1 학생 홈: 지금 운영 중인 식당(또는 전체)의 오늘 메뉴 */
export default function HomePage() {
  const data = useMenus({});
  const navigate = useNavigate();
  const [all, setAll] = useState(false);

  // 누르면 채팅 탭으로 넘어가며 이 칸이 키보드 위 입력칸 자리로 내려가 붙는다 (CSS view-transition-name: ask-input)
  function openChat() {
    primeKeyboard();
    const go = () => navigate('/ask', { state: { focus: true } });
    if (document.startViewTransition) document.startViewTransition(() => flushSync(go));
    else go();
  }

  const rows = (data?.cafeterias ?? []).map((c) => ({ c, menus: data?.days[0]?.cafeterias.find((m) => m.id === c.id) }));
  const shown = all ? rows : rows.filter((r) => statusAt(r.c) === 'open');

  return (
    <div className="screen">
      <TopBar brand meta={`${dateLabel(kstDate())} ${partOfDay()}`} />
      <div className="screen__body screen__body--tight">
        <div style={{ paddingBottom: 12 }}>
          <button type="button" className="ask-entry" onClick={openChat}>
            <Icon name="message" />
            <span>JBOB에게 물어보기</span>
            <span className="ask-entry__count">오늘 {chatRemaining()}번</span>
          </button>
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
              <p className="empty-hero__sub">{nextOpening(rows.map((r) => r.c)) ?? '오늘 운영은 모두 끝났어요'}</p>
            </div>
            <p className="section-label" style={{ paddingTop: 16 }}>
              {rows.some(({ c }) => c.meal_types.some((m) => mealState(c, m) === 'upcoming')) ? '곧 열리는 곳' : '오늘 메뉴'}
            </p>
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

/** "6호관 석식이 17:00에 가장 먼저 열려요" */
function nextOpening(list: Cafeteria[]): string | null {
  const next = list
    .flatMap((c) => c.meal_types.filter((m) => mealState(c, m) === 'upcoming').map((m) => ({ c, m, open: hoursOf(c, m)!.open })))
    .sort((a, b) => a.open.localeCompare(b.open))[0];
  return next ? `${next.c.name} ${MEAL_LABEL[next.m]}이 ${next.open}에 가장 먼저 열려요` : null;
}

function CafeTitle({ c }: { c: Cafeteria }) {
  const open = statusAt(c) === 'open';
  return (
    <div className="cafe-title">
      <span className="cafe-title__name">{c.name}</span>
      <span className={`cafe-title__status${open ? '' : ' cafe-title__status--closed'}`}>{statusText(c)}</span>
    </div>
  );
}

function CafeCard({ c, meal }: { c: Cafeteria; meal: Meal | undefined }) {
  const to = `/cafeterias/${c.id}${meal ? `?meal=${meal.meal_type}` : ''}`;
  return (
    <Link to={to} className="cafe-card">
      {!meal?.items.length && !meal?.note ? (
        <EmptyMenu closed={statusText(c) === '오늘 휴무'} small />
      ) : c.menu_fixed ? (
        <MenuCards items={meal.items} />
      ) : (
        <MealPhoto meal={meal} className="cafe-card__photo" />
      )}
      <CafeTitle c={c} />
      <Notices meal={meal} />
      {!c.menu_fixed && !!meal?.items.length && <InlineMenu items={meal.items} />}      
      {meal && hoursOf(c, meal.meal_type)?.price_label && <p className="cafe-card__price">{hoursOf(c, meal.meal_type)!.price_label}</p>}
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
        {summary || meal?.note || '오늘 메뉴가 아직 없어요'}
      </span>
    </Link>
  );
}
