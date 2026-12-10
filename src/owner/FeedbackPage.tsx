import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { hhmmOf } from '../api/time';
import { MEAL_LABEL, type OwnerFeedback } from '../api/types';
import { TopBar } from '../components/ui';
import { useOwner } from './context';
import { OwnerFoot } from './OwnerLayout';

/** "2026-12-07T12:40:00+09:00" → "12/7 12:40" */
function when(iso: string): string {
  const [, mo, da] = iso.slice(0, 10).split('-').map(Number);
  return `${mo}/${da} ${hhmmOf(iso)}`;
}

/**
 * R7 학생 의견: 관리자가 '반영'으로 고른 내 식당 의견 (GET /api/owner/feedbacks).
 * ponytail: 좋아요/아쉬워요 집계와 오늘/이번 주 나누기는 API에 없어서 뺐다. 평가는 의견 글로 같이 들어온다
 */
export default function FeedbackPage() {
  const { cafeteria, failMessage } = useOwner();
  const [list, setList] = useState<OwnerFeedback[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getOwnerFeedbacks()
      .then(setList)
      .catch((e) => setError(failMessage(e)));
  }, [failMessage]);

  return (
    <div className="screen">
      <TopBar title="학생 의견" meta={cafeteria.name} />
      <div className="screen__body">
        {error && <p className="empty">{error}</p>}
        {list?.length === 0 && (
          <div className="empty">
            <p className="empty__title">아직 전달된 의견이 없어요</p>
            <p>JBOB 팀이 확인한 학생 의견이 여기에 모여요.</p>
          </div>
        )}
        {list?.map((f) => (
          <div key={f.id} className="fb-item">
            <p className="fb-item__meta">
              {f.meal_type ? `${MEAL_LABEL[f.meal_type]}, ` : ''}
              {when(f.created_at)}
            </p>
            <p className="fb-item__text">{f.content}</p>
          </div>
        ))}
      </div>
      <OwnerFoot />
    </div>
  );
}
