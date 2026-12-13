import { useEffect, useMemo, useState } from 'react';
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
  return { list, report, error, updatedAt };
}

/** 메뉴 상세 주소. 끼니를 모르는 평가는 'etc' */
export const menuPath = (meal: MealType | null, name: string) => `/owner/feedback/${meal ?? 'etc'}/${encodeURIComponent(name)}`;
