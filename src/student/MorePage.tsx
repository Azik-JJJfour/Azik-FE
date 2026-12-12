import { Link } from 'react-router-dom';
import { Icon } from '../components/icons';
import { TabBar, TopBar } from '../components/ui';
import { STUDENT_TABS } from './data';

/** 하단 '더보기' 탭: 자주 쓰지 않는 화면(AI 앱 연결 방법, 건의)으로 가는 목록 */
export default function MorePage() {
  return (
    <div className="screen">
      <TopBar title="더보기" />
      <div className="screen__body screen__body--tight">
        <nav className="more-list" aria-label="더보기">
          <Link to="/claude-guide" className="menu-row">
            <span>
              AI 앱에서 JBOB 쓰기
              <small>내 AI 앱에 연결하면 횟수 제한 없이 물어볼 수 있어요</small>
            </span>
            <Icon name="chevron" />
          </Link>
          <Link to="/feedback" className="menu-row">
            <span>
              건의, 오류 신고
              <small>바라는 점이나 잘못된 메뉴를 알려주세요</small>
            </span>
            <Icon name="chevron" />
          </Link>
        </nav>
      </div>
      <TabBar tabs={STUDENT_TABS} />
    </div>
  );
}
