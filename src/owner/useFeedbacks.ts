import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { kstDate, kstHHMM } from '../api/time';
import type { MealType, OwnerFeedback } from '../api/types';
import { useOwner } from './context';
import { buildReport, MIN_FOR_RATIO } from './feedbackReport';

/** 보고서 기간: 오늘 / 최근 7일 */
export type Range = 'today' | 'week';
/** 최근 며칠 치를 받을지 (서버 GET /api/owner/feedbacks?days=) */
export const WEEK_DAYS = 7;

/**
 * 최근 7일 학생 의견을 불러와 고른 기간(?range=today|week)으로 보고서를 묶는다 (보고서 화면과 메뉴 상세가 같이 쓴다).
 * 기간을 고르지 않았으면 오늘 의견이 MIN_FOR_RATIO(5)개 이상일 때 오늘, 적으면 최근 7일 (하루 몇 개로는 숫자가 한두 명에 흔들린다).
 * '오늘' 치는 식당이 처음 본 날(shown_at)이 오늘인 의견이다 (서버가 오늘 치를 고르는 기준과 같다)
 */
export function useFeedbacks() {
  const { failMessage } = useOwner();
  const [params, setParams] = useSearchParams();
  const [all, setAll] = useState<OwnerFeedback[] | null>(null);
  const [error, setError] = useState('');
  /** 마지막으로 불러온 시각 "15:52" */
  const [updatedAt, setUpdatedAt] = useState('');
  // 다시 불러오기 (당겨서 새로고침). 실패해도 보던 내용은 그대로 두고 문구만 돌려준다
  const reload = useCallback(
    () =>
      api.getOwnerFeedbacks(WEEK_DAYS).then(
        (l) => {
          setAll(l);
          setUpdatedAt(kstHHMM());
          setError('');
          return '';
        },
        (e) => failMessage(e),
      ),
    [failMessage],
  );
  useEffect(() => {
    api
      .getOwnerFeedbacks(WEEK_DAYS)
      .then((l) => {
        setAll(l);
        setUpdatedAt(kstHHMM());
      })
      .catch((e) => setError(failMessage(e)));
  }, [failMessage]);

  const todays = useMemo(() => all?.filter((f) => kstDate(new Date(f.shown_at ?? f.created_at)) === kstDate()) ?? null, [all]);
  const q = params.get('range');
  const range: Range = q === 'today' || q === 'week' ? q : todays && todays.length >= MIN_FOR_RATIO ? 'today' : 'week';
  const list = range === 'today' ? todays : all;
  const report = useMemo(() => (list ? buildReport(list) : null), [list]);
  const setRange = (r: Range) =>
    setParams(
      (p) => {
        p.set('range', r);
        return p;
      },
      { replace: true },
    );
  return { list, report, error, reload, updatedAt, range, setRange };
}

/** 메뉴 상세 주소. 끼니를 모르는 평가는 'etc'. 보고서에서 고른 기간을 그대로 넘긴다 */
export const menuPath = (meal: MealType | null, name: string, range?: Range) =>
  `/owner/feedback/${meal ?? 'etc'}/${encodeURIComponent(name)}${range ? `?range=${range}` : ''}`;
