import { Link } from 'react-router-dom';
import { t } from '../lib/i18n';

/**
 * 학생 화면 맨 아래 푸터: 비공식 서비스·정보 출처 안내, AI 사용 고지, 개인정보 처리방침·문의 링크.
 * 넓은 화면은 메뉴가 있는 화면마다, 폰은 아래 탭 때문에 더보기 화면에만 (always)
 */
export function Footer({ always }: { always?: boolean }) {
  return (
    <footer className={`footer${always ? ' footer--always' : ''}`}>
      <p className="footer__brand">JBOB · {t('제주대 학생식당 메뉴')}</p>
      <p>{t('제주대학교 공식 서비스가 아니에요. 메뉴·품절은 각 식당이 올린 정보라 실제와 다를 수 있어요.')}</p>
      <p>{t('JBOB 채팅 답변과 메뉴 번역은 AI가 만들어서 틀릴 수 있어요.')}</p>
      <nav className="footer__links" aria-label={t('안내')}>
        <Link to="/privacy" className="footer__privacy">
          {t('개인정보 처리방침')}
        </Link>
        <Link to="/feedback">{t('문의·오류 신고')}</Link>
        <a href="mailto:jbobjbob303@gmail.com">jbobjbob303@gmail.com</a>
      </nav>
      <p className="footer__copy">© 2026 Azik</p>
    </footer>
  );
}
