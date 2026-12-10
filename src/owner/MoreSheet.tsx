import { useState } from 'react';
import { MEAL_LABEL } from '../api/types';
import { Icon } from '../components/icons';
import { Sheet } from '../components/ui';
import { useOwner } from './context';

/**
 * R6 상단 '더보기'를 누르면 나오는 식당 메뉴.
 * ponytail: PIN 바꾸기·팀 문의는 API와 연락처가 없어서 뺐다. 생기면 운영 시간 아래에 줄을 추가
 */
export default function MoreSheet({ onClose }: { onClose: () => void }) {
  const { cafeteria, logout } = useOwner();
  const [hours, setHours] = useState(false);

  return (
    <Sheet onClose={onClose}>
      <div>
        <h2 className="sheet-head__title">{cafeteria.name}</h2>
        <p className="sheet-head__sub">JBOB 식당용</p>
      </div>
      <div className="menu-rows">
        <button type="button" className="menu-row" aria-expanded={hours} onClick={() => setHours((v) => !v)}>
          <span>운영 시간 보기</span>
          <Icon name="chevron" />
        </button>
        {hours && (
          <p className="menu-row__detail">
            {cafeteria.meal_types.map((m) => MEAL_LABEL[m]).join(' · ')}
            <br />
            {cafeteria.close_time}에 운영을 마쳐요
          </p>
        )}
        <button type="button" className="menu-row menu-row--danger" onClick={logout}>
          <span>로그아웃</span>
        </button>
      </div>
    </Sheet>
  );
}
