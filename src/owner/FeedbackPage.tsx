import { useState } from 'react';
import { Link } from 'react-router-dom';
import { addDays, dateLabel, kstDate } from '../api/time';
import { mealName } from '../api/types';
import { Icon } from '../components/icons';
import { usePullRefresh } from '../lib/refresh';
import { Segmented, useSnackbar } from '../components/ui';
import { useOwner } from './context';
import { MIN_FOR_RATIO, num, type ItemScore, type MealReport, type Report } from './feedbackReport';
import { OwnerTopBar } from './MoreSheet';
import { OwnerFoot } from './OwnerLayout';
import ReportDoc from './ReportDoc';
import ReviewList from './ReviewList';
import { menuPath, useFeedbacks, WEEK_DAYS, type Range } from './useFeedbacks';

/** "2026-12-13" → "12월 13일 (일)" */
function longDate(date: string): string {
  const [, mo, da] = date.split('-').map(Number);
  return `${mo}월 ${da}일 ${dateLabel(date).slice(-3)}`;
}

/**
 * 보고서를 PDF로 저장: 브라우저 인쇄 창을 연다 (폰에서도 'PDF로 저장' 가능). 인쇄할 때는 화면 대신 문서판(ReportDoc)이 나온다.
 * 저장할 파일 이름이 되도록 잠깐 문서 제목을 바꾼다
 */
function savePdf(cafeteriaName: string) {
  const before = document.title;
  document.title = `JBOB 학생 의견 ${cafeteriaName} ${kstDate()}`;
  window.addEventListener('afterprint', () => (document.title = before), { once: true });
  window.print();
}

/** 고른 기간 "12월 18일 (금)" 또는 "12월 12일 (토) ~ 12월 18일 (금)" */
const periodText = (range: Range) => (range === 'today' ? longDate(kstDate()) : `${longDate(addDays(kstDate(), -(WEEK_DAYS - 1)))} ~ ${longDate(kstDate())}`);

/**
 * R7 학생 의견: 관리자가 '반영'으로 고른 내 식당 의견 (GET /api/owner/feedbacks?days=7)을 보고서로 보여준다.
 * 위에서 [오늘 | 최근 7일]을 고른다. 오늘 의견이 적으면 처음부터 최근 7일 (useFeedbacks).
 * 위는 숫자(결론 → 많이 나온 아쉬움 → 끼니별 메뉴), 아래는 학생 리뷰 카드 (배민 사장님 리뷰처럼 글은 아래에 모은다).
 * 고른 기간의 의견이 MIN_FOR_RATIO(5)개보다 적으면 숫자가 한두 명에 흔들려서, 숫자 요약 없이 글만 보여 준다.
 * 메뉴를 누르면 그 메뉴 얘기만 모은 상세로 들어간다 (MenuReviewPage)
 */
export default function FeedbackPage() {
  const { cafeteria } = useOwner();
  const { list, report, error, reload, updatedAt, range, setRange } = useFeedbacks();
  const few = !!report && report.total > 0 && report.total < MIN_FOR_RATIO;
  const week = range === 'week';
  const snack = useSnackbar(104);
  const refresh = () => reload().then((fail) => snack.show(fail || '새로 불러왔어요'));
  usePullRefresh(refresh);

  return (
    <div className="screen">
      <OwnerTopBar title="학생 의견" meta={cafeteria.name} />
      <div className="screen__body">
        {error && <p className="empty">{error}</p>}
        {list && (
          <div className="report-range">
            <Segmented
              label="보고서 기간"
              value={range}
              onChange={setRange}
              options={[
                { value: 'today', label: '오늘' },
                { value: 'week', label: `최근 ${WEEK_DAYS}일` },
              ]}
            />
          </div>
        )}
        {list?.length === 0 && (
          <div className="empty">
            <p className="empty__title">{range === 'today' ? '오늘 전달된 의견이 아직 없어요' : '아직 전달된 의견이 없어요'}</p>
            <p>{range === 'today' ? `최근 ${WEEK_DAYS}일을 눌러 이번 주 의견을 볼 수 있어요.` : 'JBOB 팀이 확인한 학생 의견이 여기에 모여요.'}</p>
          </div>
        )}
        {report && report.total > 0 && (
          <div className="report">
            {/* 1. 오늘 한눈에: 제목 → 날짜·인원·의견 수 → 끼니마다 인기 메뉴와 아쉬운 메뉴 → 언제 기준인지 */}
            <div className="report-head">
              <h2 className="report-sec__title">{range === 'today' ? '오늘 한눈에' : `최근 ${WEEK_DAYS}일 한눈에`}</h2>
              <p className="report-head__meta">
                <span>{periodText(range)}</span>
                {report.raters > 0 && <span>평가 {num(report.raters)}명</span>}
                <span>의견 {num(report.total)}개</span>
                {week && report.good + report.bad > 0 && (
                  <span>
                    좋아요 {num(report.good)} · 아쉬워요 {num(report.bad)}
                  </span>
                )}
              </p>
            </div>

            {/* 의견이 적으면 숫자 요약 대신 안내만 두고, 아래 학생 리뷰(글)를 보여 준다 */}
            {few && (
              <p className="report-few">
                의견이 {num(MIN_FOR_RATIO)}개 이상 모이면 인기 메뉴와 아쉬운 메뉴를 숫자로 요약해 드려요. 지금은 학생이 남긴 글을 그대로 보여 드려요.
              </p>
            )}
            {/* 최근 7일: 다음 주 식단·조리를 정하는 데 쓰게 반복된 아쉬움 → 다시 내면 좋을 메뉴 / 손볼 메뉴 (끼니 구분 없이) */}
            {week && !few && <WeekGlance report={report} />}
            {!few && !week && report.meals.some((m) => m.best || m.worst) && (
              <section className="glance">
                {report.meals
                  .filter((m) => m.best || m.worst)
                  .map((m) => (
                    <div key={m.meal ?? '-'} className="glance__meal">
                      <p className="glance__head">{m.meal ? mealName(m.meal, cafeteria.meal_types) : '메뉴'}</p>
                      {m.best && <Glance label="인기 메뉴" item={m.best} kind="good" to={menuPath(m.meal, m.best.name, range)} />}
                      {m.worst && <Glance label="아쉬운 메뉴" item={m.worst} kind="bad" to={menuPath(m.meal, m.worst.name, range)} />}
                    </div>
                  ))}
              </section>
            )}
            {/* 서버는 운영팀이 '반영'으로 고른 의견만 주고, 이 화면은 열 때와 당겨서 새로고침할 때 불러온다 */}
            <div className="report-live">
              {updatedAt && <p>{updatedAt} 업데이트</p>}
              <p>운영팀이 확인한 학생 평가가 들어오는 대로 반영돼요</p>
            </div>

            {/* 2. 끼니마다 한 섹션: 아쉬움이 있는 메뉴부터. 메뉴를 누르면 상세로.
                의견이 적으면 빼고, 최근 7일도 뺀다 (날마다 바뀐 메뉴가 쌓여 흐름을 가린다. 위 한눈에의 인기·아쉬운 메뉴로 충분하다) */}
            {!few && range === 'today' && report.meals.map((m) => (
              <section key={m.meal ?? '-'} className="report-sec">
                <h2 className="report-sec__title">
                  {m.meal ? mealName(m.meal, cafeteria.meal_types) : '메뉴 평가'}
                  <span className="report-sec__count">{num(m.raters)}명 평가</span>
                </h2>
                <Items meal={m.meal} items={[...m.issues, ...m.liked]} range={range} />
              </section>
            ))}

            {/* 3. 먹고 싶은 메뉴: 식단 짤 때 참고 (많이 나온 순) */}
            {report.wishes.length > 0 && (
              <section className="report-sec">
                <h2 className="report-sec__title">
                  학생들이 먹고 싶은 메뉴
                  <span className="report-sec__count">{num(report.wishes.reduce((n, w) => n + w.count, 0))}표</span>
                </h2>
                <ul className="wishes">
                  {report.wishes.map((w) => (
                    <li key={w.text} className="wish">
                      {w.text}
                      <span className="wish__count">{num(w.count)}명</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* 4. 학생 리뷰: 글은 모두 여기에 */}
            <section className="report-sec">
              <h2 className="report-sec__title">
                학생 리뷰
                <span className="report-sec__count">{num(report.reviews.length)}개</span>
              </h2>
              <ReviewList key={range} reviews={report.reviews} showAll={few} />
            </section>

            {/* 다 읽고 나서 저장하는 기능이라 맨 아래에 */}
            <button type="button" className="btn btn--outline report-save" onClick={() => savePdf(cafeteria.name)}>
              보고서 PDF로 저장
            </button>
          </div>
        )}
      </div>
      {report && report.total > 0 && <ReportDoc cafeteria={cafeteria.name} mealTypes={cafeteria.meal_types} report={report} period={periodText(range)} />}
      {snack.node}
      <OwnerFoot />
    </div>
  );
}

/** 최근 7일 '다시 내면 좋을 메뉴 / 손볼 메뉴'에 올리는 최소 표 수와 개수 (한 명만 평가한 메뉴는 순위에 올리지 않는다) */
const WEEK_MIN_VOTES = 2;
const WEEK_TOP = 3;

/**
 * 최근 7일 한눈에: 자주 나온 아쉬움(이유별, 메뉴와 상관없이) → 다시 내면 좋을 메뉴 / 손볼 메뉴 (끼니 구분 없이 3개씩, 2표 이상).
 * 메뉴는 날마다 바뀌어도 간·양·온도 문제는 주방에서 이어져서 이유별로 모은 게 일주일 단위에서 가장 쓸모 있다
 */
function WeekGlance({ report }: { report: Report }) {
  const { cafeteria } = useOwner();
  const items = report.meals.flatMap((m) => [...m.issues, ...m.liked].map((i) => ({ ...i, meal: m.meal })));
  const liked = items
    .filter((i) => i.good >= WEEK_MIN_VOTES)
    .sort((a, b) => b.good - a.good || a.bad - b.bad)
    .slice(0, WEEK_TOP);
  const fix = items
    .filter((i) => i.bad >= WEEK_MIN_VOTES)
    .sort((a, b) => b.bad - a.bad || a.good - b.good)
    .slice(0, WEEK_TOP);
  // '기타'는 이유가 아니라 맨 뒤에
  const reasons = [...report.reasons].sort((a, b) => Number(a[0] === '기타') - Number(b[0] === '기타'));
  const row = (i: (typeof items)[number], kind: 'good' | 'bad') => (
    <Link key={`${i.meal}|${i.name}`} to={menuPath(i.meal, i.name, 'week')} className="score">
      <p className="score__row">
        <span className="score__name">
          {i.name}
          {i.meal && <span className="score__meal">{mealName(i.meal, cafeteria.meal_types)}</span>}
        </span>
        <Count kind={kind} n={kind === 'good' ? i.good : i.bad} />
        <Icon name="chevron" />
      </p>
    </Link>
  );
  return (
    <>
      {reasons.length > 0 && (
        <section className="week-glance">
          <p className="glance__head">자주 나온 아쉬움</p>
          <ul className="wishes week-reasons">
            {reasons.map(([r, n]) => (
              <li key={r} className="wish">
                {r}
                <span className="wish__count">{num(n)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {liked.length > 0 && (
        <section className="week-glance">
          <p className="glance__head glance__label--good">다시 내면 좋을 메뉴</p>
          {liked.map((i) => row(i, 'good'))}
        </section>
      )}
      {fix.length > 0 && (
        <section className="week-glance">
          <p className="glance__head">손볼 메뉴</p>
          {fix.map((i) => row(i, 'bad'))}
        </section>
      )}
    </>
  );
}

/** 처음에 보여줄 개수. 나머지는 '더 보기'로 (평가가 수백 명이어도 한두 화면 안에 끝나게) */
const SHOW_ITEMS = 6;

/** 끼니의 메뉴 목록. 아쉬워요가 있는 메뉴가 먼저 (feedbackReport 에서 정렬) */
function Items({ meal, items, range }: { meal: MealReport['meal']; items: ItemScore[]; range: Range }) {
  const [all, setAll] = useState(false);
  return (
    <div className="report-items">
      {(all ? items : items.slice(0, SHOW_ITEMS)).map((i) => (
        <Score key={i.name} item={i} to={menuPath(meal, i.name, range)} />
      ))}
      {items.length > SHOW_ITEMS && (
        <button type="button" className="more-btn" onClick={() => setAll((v) => !v)}>
          {all ? '접기' : `${num(items.length - SHOW_ITEMS)}개 더 보기`}
        </button>
      )}
    </div>
  );
}

/** '오늘 한눈에' 한 줄: 라벨(인기 메뉴/아쉬운 메뉴), 메뉴 이름, 배지 하나. 누르면 메뉴 상세 */
function Glance({ label, item, kind, to }: { label: string; item: ItemScore; kind: 'good' | 'bad'; to: string }) {
  return (
    <Link to={to} className="score">
      <p className="score__row">
        <span className={`glance__label glance__label--${kind}`}>{label}</span>
        <span className="score__name">{item.name}</span>
        <Count kind={kind} n={kind === 'good' ? item.good : item.bad} />
        <Icon name="chevron" />
      </p>
    </Link>
  );
}

/** [👍 5] [👎 1] 처럼 아이콘 배지 하나씩. 0이면 그리지 않는다 (학생 리뷰 카드의 칩과 같은 색) */
function Count({ kind, n }: { kind: 'good' | 'bad'; n: number }) {
  if (!n) return null;
  return (
    <span className={`count count--${kind}`}>
      <Icon name={kind === 'good' ? 'thumbsUpSm' : 'thumbsDownSm'} />
      <span className="sr-only">{kind === 'good' ? '좋아요' : '아쉬워요'}</span>
      {num(n)}
    </span>
  );
}

/**
 * 메뉴 한 줄: 이름과 👍·👎 배지. 아쉬운 이유는 메뉴 상세에서만 보여준다. 누르면 메뉴 상세.
 * '오늘 한눈에'와 끼니 목록이 같은 줄 모양을 써서 배지·화살표 자리가 늘 같다
 */
function Score({ item, to }: { item: ItemScore; to: string }) {
  return (
    <Link to={to} className="score">
      <p className="score__row">
        <span className="score__name">{item.name}</span>
        <span className="counts">
          <Count kind="good" n={item.good} />
          <Count kind="bad" n={item.bad} />
        </span>
        <Icon name="chevron" />
      </p>
    </Link>
  );
}
