import { Link } from 'react-router-dom';
import { Icon } from '../components/icons';
import { LangPicker } from '../components/LangPicker';
import { Footer } from '../components/Footer';
import { TabBar, TopBar } from '../components/ui';
import { t } from '../lib/i18n';
import { PUSH_CONFIGURED } from '../lib/push';
import { STUDENT_TABS } from './data';

/** 하단 '더보기' 탭: 자주 쓰지 않는 화면(식당 룰렛, AI 앱 연결 방법, 건의)으로 가는 목록. 홈 배너를 지나쳐도 여기서 찾아간다 */
export default function MorePage() {
  return (
    <div className="screen">
      <TopBar title={t('더보기')} action={<LangPicker />} />
      <div className="screen__body screen__body--tight">
        <nav className="more-list" aria-label={t('더보기')}>
          <Link to="/roulette" className="menu-row">
            <span>
              {t('식당 룰렛')}
              <small>{t('어디 갈지 고민될 때 룰렛으로 정해요')}</small>
            </span>
            <Icon name="chevron" />
          </Link>
          <Link to="/claude-guide" className="menu-row">
            <span>
              {t('AI 앱에서 JBOB 쓰기')}
              <small>{t('내 AI 앱에 연결하면 횟수 제한 없이 물어볼 수 있어요')}</small>
            </span>
            <Icon name="chevron" />
          </Link>
          {PUSH_CONFIGURED && (
            <Link to="/alerts" className="menu-row">
              <span>
                {t('알림 받기')}
                <small>{t('배식 사진, 품절, 공지를 알림으로 받아요')}</small>
              </span>
              <Icon name="chevron" />
            </Link>
          )}
          <Link to="/install" className="menu-row">
            <span>
              {t('홈 화면에 추가하기')}
              <small>{t('아이폰, 안드로이드에서 앱처럼 바로 열어요')}</small>
            </span>
            <Icon name="chevron" />
          </Link>
          <Link to="/feedback" className="menu-row">
            <span>
              {t('건의, 오류 신고')}
              <small>{t('바라는 점이나 잘못된 메뉴를 알려주세요')}</small>
            </span>
            <Icon name="chevron" />
          </Link>
        </nav>
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
