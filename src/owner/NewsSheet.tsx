import { useState } from 'react';
import { Sheet } from '../components/ui';
import { markSeen, unseenNews, type News } from './news';

/** "2026-12-14" → "12월 14일" */
function day(date: string) {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}

/**
 * 소식 시트. unseen 이면 식당 화면에 들어왔을 때 안 본 소식만 한 번 띄우고, 닫으면 본 것으로 적는다 (바깥을 눌러 닫아도).
 * 아니면 더보기에서 여는 지난 소식 전체
 */
export function NewsSheet({ cafeteria, list, unseen, onClose }: { cafeteria: string; list: News[]; unseen?: boolean; onClose: () => void }) {
  const close = () => {
    markSeen(cafeteria, list);
    onClose();
  };
  return (
    <Sheet onClose={close}>
      <div>
        <h2 className="sheet__title">{unseen ? '새로 바뀐 점이 있어요' : 'JBOB 소식'}</h2>
        <p className="sheet__desc">JBOB 팀이 {cafeteria}에 알려 드려요</p>
      </div>
      <ul className="news">
        {list.map((n, i) => (
          <li key={n.id} className="news__item">
            {/* 같은 날 소식이 이어지면 날짜는 처음에만 */}
            {n.date !== list[i - 1]?.date && <p className="news__date">{day(n.date)}</p>}
            <p className="news__title">{n.title}</p>
            <p className="news__body">{n.body}</p>
          </li>
        ))}
        {!list.length && <li className="news__empty">아직 소식이 없어요</li>}
      </ul>
      <button type="button" className="btn btn--primary" onClick={close}>
        {unseen ? '확인했어요' : '닫기'}
      </button>
    </Sheet>
  );
}

/** 식당 화면에 들어왔을 때 안 본 소식이 있으면 한 번 띄운다. 첫 로그인의 '홈 화면에 추가' 안내가 떠 있으면 그 뒤에 */
export function UnseenNews({ cafeteria, waiting }: { cafeteria: string; waiting: boolean }) {
  const [list, setList] = useState(() => unseenNews(cafeteria));
  if (waiting || !list.length) return null;
  return <NewsSheet cafeteria={cafeteria} list={list} unseen onClose={() => setList([])} />;
}
