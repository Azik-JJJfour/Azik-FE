import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { mealName, type MealType, type OwnerFeedback, type OwnerReport } from '../api/types';
import { Icon } from '../components/icons';
import { useOwner } from './context';
import { buildReport, longDate, MIN_FOR_RATIO, num, savePdf } from './feedbackReport';
import { Glance, Items } from './FeedbackPage';
import { OwnerTopBar } from './MoreSheet';
import { OwnerFoot } from './OwnerLayout';
import ReportDoc from './ReportDoc';
import ReviewList from './ReviewList';
import { menuPath } from './useFeedbacks';

/** "2026-12-18" → "12월 18일" */
const shortDate = (date: string) => {
  const [, mo, da] = date.split('-').map(Number);
  return `${mo}월 ${da}일`;
};

/**
 * 리포트 보관함 (#253): 반영된 학생 의견이 있는 끼니마다 리포트 하나 ("12월 18일 중식 리포트"). 최근 60일, 최신부터.
 * 끼니가 끝나고 의견이 있으면 알림으로도 오고, 알림을 누르면 그 리포트(MealReportPage)가 바로 열린다
 */
export function ReportsPage() {
  const { cafeteria, failMessage } = useOwner();
  const [list, setList] = useState<OwnerReport[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.getOwnerReports().then(setList, (e) => setError(failMessage(e)));
  }, [failMessage]);
  const days = useMemo(() => {
    const m = new Map<string, OwnerReport[]>();
    for (const r of list ?? []) m.set(r.date, [...(m.get(r.date) ?? []), r]);
    return [...m];
  }, [list]);

  return (
    <div className="screen">
      <OwnerTopBar title="리포트 보관함" meta={cafeteria.name} backTo="/owner/feedback" />
      <div className="screen__body">
        {error && <p className="empty">{error}</p>}
        {list?.length === 0 && (
          <div className="empty">
            <p className="empty__title">아직 리포트가 없어요</p>
            <p>JBOB 팀이 확인한 학생 의견이 생기면 끼니마다 리포트가 만들어져요.</p>
          </div>
        )}
        {days.map(([date, reports]) => (
          <section key={date}>
            <h2 className="report-day">{longDate(date)}</h2>
            {reports.map((r) => (
              <Link key={r.meal_type} to={`/owner/feedback/reports/${r.date}/${r.meal_type}`} className="menu-row">
                <span>{shortDate(r.date)} {mealName(r.meal_type, cafeteria.meal_types)} 리포트</span>
                <span className="report-sec__count">의견 {num(r.count)}개</span>
                <Icon name="chevron" />
              </Link>
            ))}
          </section>
        ))}
      </div>
      <OwnerFoot />
    </div>
  );
}

/** 한 끼니 리포트: 그날 학생이 쓴 그 끼니 의견만 묶어 인기·아쉬운 메뉴 → 메뉴별 → 먹고 싶은 메뉴 → 학생 리뷰 (학생 의견 화면의 '오늘'과 같은 모양) */
export function MealReportPage() {
  const { cafeteria, failMessage } = useOwner();
  const { date = '', meal = '' } = useParams();
  const [list, setList] = useState<OwnerFeedback[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.getOwnerFeedbacksBetween(date, date).then(
      (l) => setList(l.filter((f) => f.meal_type === meal)),
      (e) => setError(failMessage(e)),
    );
  }, [date, meal, failMessage]);
  const report = useMemo(() => (list ? buildReport(list) : null), [list]);
  const mealType = meal as MealType;
  const title = `${shortDate(date)} ${mealName(mealType, cafeteria.meal_types)} 리포트`;
  const few = !!report && report.total < MIN_FOR_RATIO;
  const m = report?.meals.find((x) => x.meal === mealType);

  return (
    <div className="screen">
      <OwnerTopBar title={title} meta={cafeteria.name} backTo="/owner/feedback/reports" />
      <div className="screen__body">
        {error && <p className="empty">{error}</p>}
        {list?.length === 0 && (
          <div className="empty">
            <p className="empty__title">이 끼니에 전달된 의견이 없어요</p>
          </div>
        )}
        {report && report.total > 0 && (
          <div className="report">
            <div className="report-head">
              <h2 className="report-sec__title">한눈에</h2>
              <p className="report-head__meta">
                <span>{longDate(date)}</span>
                {report.raters > 0 && <span>평가 {num(report.raters)}명</span>}
                <span>의견 {num(report.total)}개</span>
              </p>
            </div>
            {few && (
              <p className="report-few">
                의견이 {num(MIN_FOR_RATIO)}개 이상 모이면 인기 메뉴와 아쉬운 메뉴를 숫자로 요약해 드려요. 지금은 학생이 남긴 글을 그대로 보여 드려요.
              </p>
            )}
            {!few && m && (m.best || m.worst) && (
              <section className="glance">
                <div className="glance__meal">
                  {m.best && <Glance label="인기 메뉴" item={m.best} kind="good" to={menuPath(m.meal, m.best.name, 'week')} />}
                  {m.worst && <Glance label="아쉬운 메뉴" item={m.worst} kind="bad" to={menuPath(m.meal, m.worst.name, 'week')} />}
                </div>
              </section>
            )}
            {!few && m && (
              <section className="report-sec">
                <h2 className="report-sec__title">
                  메뉴별 평가
                  <span className="report-sec__count">{num(m.raters)}명 평가</span>
                </h2>
                <Items meal={m.meal} items={[...m.issues, ...m.liked]} range="week" />
              </section>
            )}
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
            <section className="report-sec">
              <h2 className="report-sec__title">
                학생 리뷰
                <span className="report-sec__count">{num(report.reviews.length)}개</span>
              </h2>
              <ReviewList reviews={report.reviews} showAll={few} />
            </section>
            <button type="button" className="btn btn--outline report-save" onClick={() => savePdf(cafeteria.name, `${date} ${mealName(mealType, cafeteria.meal_types)}`)}>
              보고서 PDF로 저장
            </button>
          </div>
        )}
      </div>
      {report && report.total > 0 && (
        <ReportDoc cafeteria={cafeteria.name} mealTypes={cafeteria.meal_types} report={report} period={`${longDate(date)} ${mealName(mealType, cafeteria.meal_types)}`} />
      )}
      <OwnerFoot />
    </div>
  );
}
