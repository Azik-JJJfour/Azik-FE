import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
import { kstHHMM } from '../api/time';
import type { MealType, OwnerFeedback } from '../api/types';
import { useOwner } from './context';
import { buildReport } from './feedbackReport';

/** 오늘 받은 학생 의견을 불러와 보고서로 묶는다 (보고서 화면과 메뉴 상세가 같이 쓴다) */
export function useFeedbacks() {
  const { failMessage } = useOwner();
  const [list, setList] = useState<OwnerFeedback[] | null>(null);
  const [error, setError] = useState('');
  /** 마지막으로 불러온 시각 "15:52" */
  const [updatedAt, setUpdatedAt] = useState('');
  // 다시 불러오기 (당겨서 새로고침). 실패해도 보던 내용은 그대로 두고 문구만 돌려준다
  const reload = useCallback(
    () =>
      api.getOwnerFeedbacks().then(
        (l) => {
          setList(l);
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
      .getOwnerFeedbacks()
      .then((l) => {
        setList(l);
        setUpdatedAt(kstHHMM());
      })
      .catch((e) => setError(failMessage(e)));
  }, [failMessage]);
  const report = useMemo(() => (list ? buildReport(list) : null), [list]);
  return { list, report, error, reload, updatedAt };
}

/** 메뉴 상세 주소. 끼니를 모르는 평가는 'etc' */
export const menuPath = (meal: MealType | null, name: string) => `/owner/feedback/${meal ?? 'etc'}/${encodeURIComponent(name)}`;
