import { useParams } from 'react-router-dom';
import { mealName, type MealType } from '../api/types';
import PullToRefresh from '../components/PullToRefresh';
import { TopBar, useSnackbar } from '../components/ui';
import { Icon } from '../components/icons';
import { num } from './feedbackReport';
import { OwnerFoot } from './OwnerLayout';
import ReviewList from './ReviewList';
import { useFeedbacks } from './useFeedbacks';
import { useOwner } from './context';

/**
 * 학생 의견 > 메뉴 상세: 보고서에서 메뉴를 누르면 들어온다 (/owner/feedback/:meal/:name).
 * 그 메뉴의 좋아요·아쉬워요와 이유, 그 메뉴를 평가한 리뷰만 모아 보여준다
 */
export default function MenuReviewPage() {
  const params = useParams();
  const meal = (params.meal === 'etc' ? null : params.meal) as MealType | null;
  const name = params.name ?? '';
  const { cafeteria } = useOwner();
  const { report, error, reload } = useFeedbacks();
  const snack = useSnackbar(104);
  const refresh = () => reload().then((fail) => snack.show(fail || '새로 불러왔어요'));
  const m = report?.meals.find((x) => x.meal === meal);
  const item = m && [...m.issues, ...m.liked].find((i) => i.name === name);
  const total = item ? item.good + item.bad : 0;
  const reasons = item ? Object.entries(item.reasons).sort((a, b) => b[1] - a[1]) : [];
  const reviews = report?.reviews.filter((r) => r.meal === meal && r.votes.some((v) => v.name === name)) ?? [];

  return (
    <div className="screen">
      <TopBar title={name} meta={meal ? mealName(meal, cafeteria.meal_types) : undefined} backTo="/owner/feedback" />
      <div className="screen__body">
        <PullToRefresh onRefresh={refresh} />
        {error && <p className="empty">{error}</p>}
        {report && !item && <p className="empty">오늘 이 메뉴에 남은 평가가 없어요</p>}
        {item && (
          <div className="report">
            <div className="menu-review__head">
              <p className="report-head__meta">
                <span>{meal ? mealName(meal, cafeteria.meal_types) : '메뉴'}</span>
                <span>평가 {num(total)}명</span>
              </p>
              <div className="menu-stat">
                <p className="menu-stat__cell menu-stat__cell--good">
                  <span>
                    <Icon name="thumbsUpSm" />
                    좋아요
                  </span>
                  <b>{num(item.good)}</b>
                </p>
                <p className="menu-stat__cell">
                  <span>
                    <Icon name="thumbsDownSm" />
                    아쉬워요
                  </span>
                  <b>{num(item.bad)}</b>
                </p>
              </div>
              {reasons.length > 0 && (
                <div className="report-reasons">
                  <p className="report-reasons__label">아쉬운 이유</p>
                  <div className="report-reasons__chips">
                    {reasons.map(([r, n]) => (
                      <span key={r} className="tag-chip">
                        {r} <b>{num(n)}</b>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <section className="report-sec">
              <h2 className="report-sec__title">이 메뉴 리뷰</h2>
              <ReviewList reviews={reviews} focus={name} />
            </section>
          </div>
        )}
      </div>
      {snack.node}
      <OwnerFoot />
    </div>
  );
}
