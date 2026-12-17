import { Link } from 'react-router-dom';
import { t } from '../lib/i18n';
import { ThemeToggle } from './ThemeToggle';

/**
 * 학생 화면 맨 아래 푸터: 만든 사람(학생 프로젝트)·정보 출처 안내, AI 사용 고지, 개인정보 처리방침·문의 링크.
 * 채팅을 뺀 학생 화면(홈·주간 메뉴·식당·AI 앱 연결·더보기)의 본문 맨 끝에 둔다. 내용이 짧으면 화면 맨 아래에 붙는다
 */
export function Footer() {
  // 바깥 칸(footer-slot)이 위 내용과 40px 띄우고, 내용이 짧으면 화면 맨 아래로 내려간다
  return (
    <div className="footer-slot">
      <footer className="footer">
        <div className="footer__top">
          <p className="footer__brand">JBOB {t('제주대 학생식당 메뉴')}</p>
          <ThemeToggle />
        </div>
        <p>{t('제주대학교 컴퓨터공학과 학생들이 만든 프로젝트입니다.')}</p>
        <p>{t('메뉴와 품절은 각 식당이 직접 올린 정보입니다.')}</p>
        {/* 인공지능 기본법: AI로 만든 결과라는 것만 알린다 */}
        <p>{t('JBOB 채팅 답변과 메뉴 번역은 AI로 만듭니다.')}</p>
        <nav className="footer__links" aria-label={t('안내')}>
          <Link to="/privacy" className="footer__privacy">
            {t('개인정보 처리방침')}
          </Link>
          <Link to="/feedback">{t('문의, 오류 신고')}</Link>
          <a href="mailto:jbobjbob303@gmail.com">jbobjbob303@gmail.com</a>
        </nav>
        <p className="footer__copy">© 2026 JJJFOUR</p>
      </footer>
    </div>
  );
}
