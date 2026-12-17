import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Jebap } from '../components/Jebap';
import { t } from '../lib/i18n';

interface Banner {
  to: string;
  title: string;
  sub: string;
  /** 카드 배경색 번호 (styles.css 의 --banner-1~4). 카드마다 달라야 다른 배너인 줄 안다 */
  tone: 1 | 2 | 3 | 4;
  art: ReactNode;
}

/** 홈 화면 앱으로 열었는지 (이미 추가했으면 '홈 화면에 추가' 배너는 숨긴다) */
const installed = () => {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
};

/**
 * 홈 'JBOB에게 물어보기' 아래 배너. 옆으로 밀어 넘기고 아래 점으로 몇 번째인지 보여 준다.
 * 그림은 우선 제밥이로 두고, 피그마 일러스트가 생기면 art 만 바꾼다
 */
export function HomeBanners() {
  const [index, setIndex] = useState(0);
  const banners: Banner[] = [
    { to: '/roulette', title: t('어디 갈지 고민될 땐?'), sub: t('룰렛 돌려서 식당 정하기'), tone: 1, art: <Jebap className="jebap--color" /> },
    ...(installed()
      ? []
      : [{ to: '/install', title: t('앱처럼 바로 열기'), sub: t('홈 화면에 JBOB 추가하는 방법'), tone: 2 as const, art: <Jebap chef className="jebap--color" /> }]),
    { to: '/claude-guide', title: t('Claude에게 학식 물어보기'), sub: t('Claude에 JBOB 연결하는 방법'), tone: 3, art: <Jebap ai className="jebap--color" /> },
    { to: '/feedback', title: t('식당에 하고 싶은 말 있나요?'), sub: t('건의는 식당에 바로 전해져요'), tone: 4, art: <Jebap sign="faculty" className="jebap--color" /> },
  ];
  return (
    <section className="banners" aria-label={t('안내 배너')}>
      <div className="banners__track" onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {banners.map((b) => (
          <Link key={b.to} to={b.to} className={`banner banner--${b.tone}`}>
            <span className="banner__text">
              <b>{b.title}</b>
              <span>{b.sub}</span>
            </span>
            <span className="banner__art" aria-hidden="true">
              {b.art}
            </span>
          </Link>
        ))}
      </div>
      {banners.length > 1 && (
        <span className="banners__dots" aria-hidden="true">
          {banners.map((b, i) => (
            <span key={b.to} className={i === index ? 'is-on' : undefined} />
          ))}
        </span>
      )}
    </section>
  );
}
