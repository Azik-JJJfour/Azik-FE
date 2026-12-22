import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { hoursOf, mealNow, mealState, nextOpenText, openOrder, partOfDay, statusAt, statusText } from '../api/status';
import { dateLabel, kstDate } from '../api/time';
import { mealWord, type Cafeteria, type CafeteriaMenus, type Meal } from '../api/types';
import { Icon } from '../components/icons';
import { Footer } from '../components/Footer';
import { HomeBanners } from './HomeBanners';
import { PushAsk } from '../components/PushAsk';
import { setStudentPush, shouldAskPush } from '../lib/push';
import { Jebap } from '../components/Jebap';
import { TabBar, TopBar } from '../components/ui';
import { LangPicker } from '../components/LangPicker';
import { t, tr } from '../lib/i18n';
import { primeKeyboard } from '../lib/keyboard';
import { CAFE_SIGNS, chatRemaining, STUDENT_TABS, TODAY, useMenus } from './data';
import { EmptyMenu, InlineMenu, MealPhoto, MenuCards, Notices } from './parts';

/** 카드에 보여줄 끼니: 운영 시간으로 고른 지금 끼니, 그 끼니 메뉴가 없으면 메뉴가 있는 첫 끼니 */
function cardMeal(c: Cafeteria, menus: CafeteriaMenus | undefined): Meal | undefined {
  const want = menus?.meals.find((m) => m.meal_type === mealNow(c));
  if (want?.items.length) return want;
  // 간편식은 안내만 있고 조식은 파는 시간처럼, 지금 하는 다른 끼니에 메뉴가 있으면 그쪽을 보여준다
  const open = menus?.meals.find((m) => m.items.length && mealState(c, m.meal_type) === 'open');
  return open ?? want ?? menus?.meals.find((m) => m.items.length);
}

/**
 * 같은 운영 상태 안에서의 순서: 카드 끼니 사진을 먼저 올린 식당이 위, 사진이 없는 식당은 그 아래,
 * 메뉴가 매일 같은 식당(교수회관)은 맨 뒤. 사진을 다시 올려도 처음 올린 시각으로 정해서 순서가 흔들리지 않는다
 */
function photoOrder(c: Cafeteria, meal: Meal | undefined): string {
  if (c.menu_fixed) return '2';
  const times = (meal?.photos ?? []).map((p) => p.at);
  if (!times.length && meal?.photo_uploaded_at) times.push(meal.photo_uploaded_at);
  return times.length ? `0 ${times.sort()[0]}` : '1';
}

/**
 * S1 학생 홈: 모든 식당의 오늘 메뉴. 운영 중인 곳이 위, 운영 중이 아닌 곳은 아래에 두고
 * 사진 위에 '지금 운영 중이 아니에요'와 여는 시각을 덮는다 (배달앱의 준비 중 가게처럼)
 */
export default function HomePage() {
  const data = useMenus(TODAY);
  // 처음 열 때 알림 켜기 (#285). 연 순간 한 번만 정한다 (켠 뒤 다시 그려도 안 바뀌게)
  const [askPush] = useState(() => shouldAskPush('student'));
  const navigate = useNavigate();

  // 누르면 채팅 탭으로 넘어가며 이 칸이 키보드 위 입력칸 자리로 내려가 붙는다 (CSS view-transition-name: ask-input)
  function openChat(e: React.MouseEvent<HTMLButtonElement>) {
    primeKeyboard();
    // 이 칸이 있던 자리. 폰에서는 채팅 화면이 여기서부터 입력칸을 내려 붙인다
    const { left: x, top: y } = e.currentTarget.getBoundingClientRect();
    const go = () => navigate('/ask', { state: { focus: true, from: { x, y } } });
    // 폰(손가락)은 키보드가 뜨면서 화면 크기가 바뀌어 브라우저 전환 효과가 건너뛰어진다 → 채팅 화면이 직접 움직인다 (AskPage)
    if (document.startViewTransition && !window.matchMedia('(pointer: coarse)').matches) document.startViewTransition(() => flushSync(go));
    else go();
  }

  const rows = (data?.cafeterias ?? [])
    .map((c) => ({ c, menus: data?.days[0]?.cafeterias.find((m) => m.id === c.id) }))
    .map((r) => ({ ...r, key: `${openOrder(r.c)}|${photoOrder(r.c, cardMeal(r.c, r.menus))}` }))
    .sort((a, b) => a.key.localeCompare(b.key));
  const noneOpen = !!data && !data.error && rows.length > 0 && !rows.some((r) => statusAt(r.c) === 'open');
  // 다른 식당 중 하나라도 배식 사진이 보이는지 (교수회관 예시 사진을 운영 중이 아닐 때도 보여 줄지 정한다)
  const othersHavePhotos = rows.some((r) => !r.c.menu_fixed && photoOrder(r.c, cardMeal(r.c, r.menus)).startsWith('0'));
  const next = noneOpen ? nextOpening(rows.map((r) => r.c)) : null;

  return (
    <div className="screen">
      <TopBar brand meta={`${dateLabel(kstDate())} ${partOfDay()}`} action={<LangPicker />} />
      <div className="screen__body screen__body--tight screen__body--wide">
        {/* 태블릿·웹에서만: 위쪽 바 대신 인사 문구 (폰은 위쪽 바에 날짜) */}
        <div className="home-hero">
          <div className="home-hero__top">
            <p className="home-hero__date">
              {dateLabel(kstDate())} {partOfDay()}
            </p>
            <LangPicker />
          </div>
          <h1 className="home-hero__title">{t('오늘 {part}, 어디서 먹을까요?', { part: partOfDay() })}</h1>
          <p className="home-hero__sub">{t('제주대 학생식당의 오늘 메뉴와 품절을 한눈에')}</p>
        </div>
        <div className="home-ask" style={{ paddingBottom: 12 }}>
          <button type="button" className="ask-entry" onClick={openChat}>
            <Icon name="message" />
            <span>{t('JBOB에게 물어보기')}</span>
            <span className="ask-entry__count">{t('오늘 {n}번', { n: chatRemaining() })}</span>
          </button>
        </div>
        {/* JBOB에게 물어보기 아래에 배너 */}
        <HomeBanners cafeterias={data?.cafeterias} />
        {askPush && (
          <PushAsk
            who="student"
            ready={!!data?.cafeterias.length}
            enable={() => setStudentPush((data?.cafeterias ?? []).map((c) => c.id))}
            text={{
              title: t('새 메뉴 알림 받기'),
              desc: t('모든 식당의 배식 사진, 품절, 공지가 올라오면 알려 드려요. 끄고 싶으면 더보기 › 알림 받기에서 식당마다 끌 수 있어요'),
              later: t('다음에'),
              on: t('알림 켜기'),
              doneTitle: t('모든 식당 알림을 켰어요'),
              doneDesc: t('끄고 싶으면 더보기 › 알림 받기에서 식당마다 끌 수 있어요'),
              ok: t('확인'),
              denied: t('알림을 허용해야 받을 수 있어요'),
              failed: t('알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요'),
            }}
          />
        )}
        {data?.error && <p className="empty">{t('메뉴를 불러오지 못했어요. 잠시 뒤 다시 열어주세요.')}</p>}

        {noneOpen && (
          <div className="empty-hero">
            <p className="empty-hero__title">{t('지금 운영 중인 식당이 없어요')}</p>
            <p className="empty-hero__sub">{next?.text ?? t('오늘 운영은 모두 끝났어요')}</p>
            {/* 오른쪽 아래에 제밥이를 선에 걸쳐 상반신만 보이게. 곧 열 식당이 있으면 그 식당 간판을 든 제밥이, 오늘 다 끝났으면 자는 제밥이.
                글 흐름에서 빼서 번역해 길어진 제목도 가로 전체를 쓴다 */}
            {next && CAFE_SIGNS[next.c.name] ? (
              <Jebap sign={CAFE_SIGNS[next.c.name]} className="jebap--color empty-hero__jebap empty-hero__jebap--sign" />
            ) : (
              <Jebap sleep className="jebap--color empty-hero__jebap" />
            )}
          </div>
        )}
        <div className="cafe-list">
          {rows.map(({ c, menus }) => (
            <CafeCard key={c.id} c={c} meal={cardMeal(c, menus)} plainFixed={!othersHavePhotos} />
          ))}
          {/* 처음 열어 받아 둔 메뉴가 없을 때: 카드 자리를 미리 잡아 두어 메뉴가 와도 화면이 접혔다 펴지지 않게 한다 */}
          {!data && [0, 1, 2].map((i) => <CafeCardSkeleton key={i} />)}
        </div>

        {/* 태블릿·웹에서만: 카드 아래 바로가기 (폰은 하단 탭·더보기로 간다) */}
        <nav className="home-links" aria-label={t('바로가기')}>
          {HOME_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="home-link">
              <span className="home-link__icon">
                <Icon name={l.icon} />
              </span>
              <span className="home-link__text">
                <b>{t(l.title)}</b>
                <span>{t(l.desc)}</span>
              </span>
              <Icon name="chevron" />
            </Link>
          ))}
        </nav>
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}

const HOME_LINKS = [
  { to: '/week', icon: 'tabWeek', title: '이번 주 메뉴', desc: '이번 주엔 어떤 메뉴가 나올까?' },
  { to: '/claude-guide', icon: 'tabLink', title: 'AI 앱에서 JBOB 쓰기', desc: '평소 쓰는 AI에게 학식을 물어봐요' },
  { to: '/feedback', icon: 'message', title: '건의, 오류 신고', desc: '바라는 점이나 잘못된 메뉴를 알려주세요' },
] as const;

/** "6호관 석식이 17:00에 가장 먼저 열려요" */

function nextOpening(list: Cafeteria[]): { c: Cafeteria; text: string } | null {
  const next = list
    .flatMap((c) => c.meal_types.filter((m) => mealState(c, m) === 'upcoming').map((m) => ({ c, m, open: hoursOf(c, m)!.open })))
    .sort((a, b) => a.open.localeCompare(b.open))[0];
  return next
    ? { c: next.c, text: t('{cafe} {meal}이 {time}에 가장 먼저 열려요', { cafe: tr(next.c.name, next.c.name_tr), meal: mealWord(next.m, next.c.meal_types), time: next.open }) }
    : null;
}

function CafeCardSkeleton() {
  return (
    <div className="cafe-card cafe-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--media" />
      <div className="skeleton skeleton--title" />
      <div className="skeleton skeleton--line" />
    </div>
  );
}

function CafeTitle({ c, open }: { c: Cafeteria; open: boolean }) {
  return (
    <div className="cafe-title">
      <span className="cafe-title__name">{tr(c.name, c.name_tr)}</span>
      {open && <span className="cafe-title__status">{statusText(c)}</span>}
    </div>
  );
}

/**
 * plainFixed: 다른 식당에 배식 사진이 하나도 없을 때(오픈 전 아침 등). 교수회관 사진은 실제 배식 사진이 아니라 늘 같은 예시 사진이라,
 * 그때 운영 중이 아니면 교수회관만 사진이 보여 튀지 않게 사진 없이 안내 상자만 둔다. 다른 식당에 사진이 있으면 똑같이 어둡게 깔아 보여 준다
 */
function CafeCard({ c, meal, plainFixed }: { c: Cafeteria; meal: Meal | undefined; plainFixed: boolean }) {
  const to = `/cafeterias/${c.id}${meal ? `?meal=${meal.meal_type}` : ''}`;
  const open = statusAt(c) === 'open';
  const empty = !meal?.items.length && !meal?.note;
  const noPhoto = c.menu_fixed && plainFixed;
  const closed = (
    <p className={`cafe-card__closed${empty || noPhoto ? ' cafe-card__closed--solid' : ''}`}>
      <Icon name="bowlRice" />
      <span>{t('지금 운영 중이 아니에요')}</span>
      <b>{nextOpenText(c)}</b>
    </p>
  );
  // 운영 중이 아닌데 메뉴도 없으면 '메뉴 준비 중' 칸 대신 안내 상자만 (위에 덮으면 글자가 겹친다). 교수회관은 위 plainFixed 참고
  if (!open && (empty || noPhoto)) {
    return (
      <Link to={to} className="cafe-card">
        {closed}
        <CafeTitle c={c} open={open} />
        {/* 교수회관은 사진만 숨기고 메뉴 이름 줄은 그대로 */}
        {!!meal?.items.length && <InlineMenu items={meal.items} />}
        {meal && <Price c={c} meal={meal} />}
      </Link>
    );
  }
  return (
    <Link to={to} className="cafe-card">
      <div className={`cafe-card__media${open ? '' : ' cafe-card__media--closed'}`}>
        {empty ? (
          <EmptyMenu closed={statusText(c) === t('오늘 휴무')} small />
        ) : c.menu_fixed ? (
          <MenuCards items={meal.items} />
        ) : (
          <MealPhoto meal={meal} className="cafe-card__photo" />
        )}
        {!open && closed}
      </div>
      <CafeTitle c={c} open={open} />
      <Notices meal={meal} time={false} />
      {/* 메뉴가 정해진 교수회관도 다른 식당처럼 메뉴 이름을 한 줄로 (위 사진 칸은 메뉴 하나씩만 보여서) */}
      {!!meal?.items.length && <InlineMenu items={meal.items} />}
      {meal && <Price c={c} meal={meal} />}
    </Link>
  );
}

/** 그 끼니 가격 "6,000원" (없으면 그리지 않는다) */
function Price({ c, meal }: { c: Cafeteria; meal: Meal }) {
  const h = hoursOf(c, meal.meal_type);
  return h?.price_label ? <p className="cafe-card__price">{tr(h.price_label, h.price_label_tr)}</p> : null;
}
