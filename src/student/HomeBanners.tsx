import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Jebap } from '../components/Jebap';
import { t } from '../lib/i18n';
import { AskAgentArt, RouletteArt } from './BannerArt';

interface Banner {
  to: string;
  title: string;
  sub: string;
  /** 카드 배경색 번호 (styles.css 의 --banner-1~4). 카드마다 달라야 다른 배너인 줄 안다 */
  tone: 1 | 2 | 3 | 4;
  art: ReactNode;
  /** 그림이 앱 아이콘처럼 카드 가운데에 놓이는지 (제밥이 그림은 아래가 카드 밖으로 잘린다) */
  icon?: boolean;
}

/** 홈 화면 앱으로 열었는지 (이미 추가했으면 '홈 화면에 추가' 배너는 숨긴다) */
const installed = () => {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
};

/** 자동으로 다음 배너로 넘기는 간격, 넘어가는 데 걸리는 시간, 손으로 만진 뒤 다시 자동으로 넘기기까지 기다리는 시간 */
const AUTO_MS = 5000;
const SLIDE_MS = 600;
const HOLD_MS = 2000;

/** 배너 한 장이 차지하는 폭 (카드 사이 간격까지) */
const step = (el: HTMLElement) => {
  const [a, b] = el.children as unknown as HTMLElement[];
  return b ? b.offsetLeft - a.offsetLeft : el.clientWidth;
};

/**
 * 홈 맨 위 배너. 5초마다 다음 배너로 부드럽게(0.6초) 넘어가고, 마지막 다음에는 되감지 않고 같은 방향으로 넘어가며 처음 배너가 나온다.
 * 손으로 처음에서 왼쪽으로 밀면 마지막 배너가 나온다 (앞뒤에 복사본을 붙여 두고, 복사본에 닿는 순간 눈에 띄지 않게 진짜 자리로 옮긴다). 넓은 화면은 아래 점으로 몇 번째인지 보여 준다.
 * 손으로 밀거나 누르면 멈췄다가 2초 동안 안 만지면 다시 자동으로 넘긴다 (화면을 위아래로 내리다 배너를 스쳐도 만진 것으로 쳐서, 길면 늘 멈춰 있다). 화면이 안 보이거나 움직임 줄이기를 켰으면 자동으로 넘기지 않는다.
 * 그림은 우선 제밥이로 두고, 피그마 일러스트가 생기면 art 만 바꾼다
 */
export function HomeBanners() {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const heldUntil = useRef(0);
  const sliding = useRef(0); // 넘어가는 중인 requestAnimationFrame 번호
  const stopSlide = () => {
    cancelAnimationFrame(sliding.current);
    if (track.current) track.current.style.scrollSnapType = '';
  };
  const hold = () => {
    heldUntil.current = Date.now() + HOLD_MS;
    stopSlide(); // 넘어가는 중에 만지면 바로 멈추고 손을 따라간다
  };
  /** 브라우저 기본 부드러운 스크롤은 휙 지나가서, 빠르게 출발해 부드럽게 멈추게 직접 옮긴다 (그동안 칸 맞춤은 끈다) */
  const slideTo = (el: HTMLElement, left: number) => {
    stopSlide();
    const from = el.scrollLeft;
    const start = performance.now();
    el.style.scrollSnapType = 'none';
    const tick = (time: number) => {
      const p = Math.min((time - start) / SLIDE_MS, 1);
      const eased = 1 - (1 - p) ** 4; // 빠르게 출발해 부드럽게 감속 (손으로 툭 민 것처럼)
      el.scrollLeft = from + (left - from) * eased;
      if (p < 1) {
        sliding.current = requestAnimationFrame(tick);
        return;
      }
      // 칸 맞춤을 다시 켜면 iOS 사파리는 넘기기 전 칸으로 되돌아갈 수 있어서, 켠 뒤 두 번 더 제자리를 맞춘다
      el.style.scrollSnapType = '';
      el.scrollLeft = left;
      sliding.current = requestAnimationFrame(() => {
        el.scrollLeft = left;
        sliding.current = requestAnimationFrame(() => (el.scrollLeft = left));
      });
    };
    sliding.current = requestAnimationFrame(tick);
  };
  const banners: Banner[] = [
    { to: '/roulette', title: t('어디 갈지 고민될 땐?'), sub: t('룰렛 돌려서 식당 정하기'), tone: 1, art: <RouletteArt /> },
    ...(installed()
      ? []
      : [{
          to: '/install',
          title: t('앱처럼 바로 열기'),
          sub: t('홈 화면에 JBOB 추가하는 방법'),
          tone: 2 as const,
          // 홈 화면에 생기는 학생용 앱 아이콘 그대로 (피그마 '학생')
          art: <img className="banner__app-icon" src="/icons/student-192.png" alt="" />,
          icon: true,
        }]),
    { to: '/claude-guide', title: t('Claude에게 학식 물어보기'), sub: t('Claude에 JBOB 연결하는 방법'), tone: 3, art: <AskAgentArt />, icon: true },
    { to: '/feedback', title: t('식당에 하고 싶은 말 있나요?'), sub: t('건의는 식당에 바로 전해져요'), tone: 4, art: <Jebap sign="faculty" className="jebap--color" /> },
  ];
  const count = banners.length;
  // 앞뒤에 복사본이 하나씩 있다: [마지막 복사본, 1 … count, 처음 복사본]. 진짜 처음은 1번째 자리라 거기서 시작한다
  const loop = count > 1;
  const slides = loop ? [banners[count - 1], ...banners, banners[0]] : banners;
  useLayoutEffect(() => {
    const el = track.current;
    if (el && loop) el.scrollLeft = step(el);
  }, [loop]);
  useEffect(() => {
    if (count < 2 || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      const el = track.current;
      if (!el || document.hidden || Date.now() < heldUntil.current) return;
      // 마지막 다음은 처음 복사본(count + 1 번째 자리)으로 넘어간다. 닿으면 onScroll 이 진짜 처음으로 옮긴다
      const next = Math.min(Math.round(el.scrollLeft / step(el)) + 1, count + 1);
      slideTo(el, next * step(el));
    }, AUTO_MS);
    return () => {
      window.clearInterval(timer);
      cancelAnimationFrame(sliding.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- slideTo 는 ref 만 쓴다
  }, [count]);

  return (
    <section className="banners" aria-label={t('안내 배너')}>
      <div
        ref={track}
        className="banners__track"
        onScroll={(e) => {
          const el = e.currentTarget;
          const at = el.scrollLeft / step(el);
          if (!loop) return;
          setIndex((Math.round(at) - 1 + count) % count);
          // 복사본에 다 닿았으면 같은 그림의 진짜 자리로 옮긴다 (옮긴 줄 모른다).
          // 끝 복사본 → 진짜 처음, 첫 복사본(처음에서 왼쪽으로 민 것) → 진짜 마지막
          if (at >= count + 1 - 0.01) el.scrollTo({ left: step(el), behavior: 'instant' });
          else if (at <= 0.01) el.scrollTo({ left: count * step(el), behavior: 'instant' });
        }}
        // 손으로 만지는 동안과 그 뒤 잠깐은 자동으로 넘기지 않는다
        onPointerDown={hold}
        onTouchStart={hold}
        onTouchMove={hold}
        onWheel={hold}
        onFocus={hold}
        onKeyDown={hold}
      >
        {/* 앞뒤 복사본은 화면 읽기·키보드에서 건너뛴다 */}
        {slides.map((b, i) => {
          const copy = loop && (i === 0 || i === count + 1);
          return (
            <Link
              key={copy ? `${b.to}-copy-${i}` : b.to}
              to={b.to}
              className={`banner banner--${b.tone}`}
              {...(copy && { 'aria-hidden': true, tabIndex: -1 })}
            >
              <span className="banner__text">
                <b>{b.title}</b>
                <span>{b.sub}</span>
              </span>
              <span className={`banner__art${b.icon ? ' banner__art--icon' : ''}`} aria-hidden="true">
                {b.art}
              </span>
            </Link>
          );
        })}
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
