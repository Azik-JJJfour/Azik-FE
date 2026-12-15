import { useEffect, useId, useRef, useState } from 'react';

/** 이만큼(px) 끌어내리면 놓았을 때 새로 불러온다 */
const READY = 80;
/** 손가락이 움직인 거리의 절반만 내려와서 묵직하게 느껴지게 */
const DRAG = 0.5;
const MAX = 112;
/** 불러오는 동안 그릇과 글자가 들어갈 높이 */
const BUSY = 92;
/** 응답이 빨라도 이만큼(ms)은 그릇을 보여 줘서 깜빡이고 사라지지 않게 */
const MIN_BUSY = 1200;

/**
 * 당겨서 새로고침: 화면 맨 위에서 아래로 끌어내렸다 놓으면 onRefresh 를 부른다 (터치 화면에서만).
 * '홈 화면에 추가'로 앱처럼 띄우면 브라우저 기본 당겨서 새로고침이 없어서 직접 만든다.
 * 이 화면에 있는 동안은 브라우저 기본 동작(페이지 전체 새로고침)이 겹치지 않게 막는다
 */
export default function PullToRefresh({ onRefresh }: { onRefresh: () => Promise<unknown> }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const latest = useRef({ onRefresh, busy });
  useEffect(() => {
    latest.current = { onRefresh, busy };
  });

  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overscrollBehaviorY;
    html.style.overscrollBehaviorY = 'contain';
    let startY: number | null = null;
    let moved = 0;

    const onStart = (e: TouchEvent) => {
      startY = window.scrollY <= 0 && !latest.current.busy ? e.touches[0].clientY : null;
      moved = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (startY == null) return;
      moved = Math.max(0, e.touches[0].clientY - startY);
      if (window.scrollY > 0) moved = 0;
      setPull(Math.min(moved * DRAG, MAX));
      // 아래로 끄는 동안은 화면이 같이 튀지 않게
      if (moved > 8 && e.cancelable) e.preventDefault();
    };
    const onEnd = async () => {
      if (startY == null) return;
      const go = moved * DRAG >= READY;
      startY = null;
      moved = 0;
      setPull(0);
      if (!go) return;
      setBusy(true);
      try {
        await Promise.all([latest.current.onRefresh(), new Promise((r) => setTimeout(r, MIN_BUSY))]);
      } finally {
        setBusy(false);
      }
    };

    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      html.style.overscrollBehaviorY = before;
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  const ready = pull >= READY;
  const height = busy ? BUSY : pull;
  // 당기는 만큼 그릇이 커지며 나타나고, 놓을 만큼 당기면 제 크기
  const grow = busy ? 1 : Math.min(pull / READY, 1);
  return (
    <div className={`ptr${pull ? ' ptr--dragging' : ''}`} style={{ height }} aria-live="polite">
      {(busy || pull > 0) && (
        <div className="ptr__inner">
          <span className={`ptr__bowl${ready || busy ? ' is-ready' : ''}`} style={{ opacity: grow, transform: `scale(${0.55 + 0.45 * grow})` }}>
            <Bowl />
          </span>
          <p className="ptr__label">{busy ? '불러오는 중' : ready ? '놓으면 새로 불러와요' : '당겨서 새로고침'}</p>
        </div>
      )}
    </div>
  );
}

/**
 * 밥그릇: 그릇 안에서 밥 → 면 → 국이 차례로 솟아올랐다 들어가고, 그릇은 받을 때마다 살짝 눌린다.
 * 당기는 동안부터 불러오는 동안까지 끊기지 않고 계속 돈다 (styles.css .bowl).
 * 꽉 찬 한 색 아이콘: 48 격자, 막대 굵기 2.5, 도형 사이 틈 2 로 통일한다
 */
function Bowl() {
  // 음식이 그릇 윗선(틈 위) 아래로 내려가면 안 보이게 자른다
  const clip = useId();
  return (
    <svg className="bowl" viewBox="0 0 48 48" aria-hidden="true">
      <clipPath id={clip}>
        <rect y="-12" width="48" height="36" />
      </clipPath>
      <g className="bowl__dish">
        <g clipPath={`url(#${clip})`}>
          <g className="bowl__food bowl__food--rice">
            <path d="M9 24c0-7.2 6.7-12 15-12s15 4.8 15 12z" />
            <g className="bowl__cut">
              <rect x="15.5" y="17.25" width="4" height="2.5" rx="1.25" transform="rotate(-25 17.5 18.5)" />
              <rect x="22" y="14.75" width="4" height="2.5" rx="1.25" />
              <rect x="28.5" y="17.25" width="4" height="2.5" rx="1.25" transform="rotate(25 30.5 18.5)" />
            </g>
          </g>
          <g className="bowl__food bowl__food--noodle">
            <path d="M10 24c0-2.6 6.3-4 14-4s14 1.4 14 4z" />
            <g className="bowl__lift">
              <path className="bowl__bar" d="M20.5 20.5c-1.1-1.4 1.1-2.8 0-4.2s1.1-2.8 0-4.2" />
              <path className="bowl__bar" d="M26 20.5c-1.1-1.4 1.1-2.8 0-4.2s1.1-2.8 0-4.2" />
              <path className="bowl__gap" d="M14 6.5L40 1M15 10.9L41 5.4" />
              <path className="bowl__bar" d="M14 6.5L40 1M15 10.9L41 5.4" />
            </g>
          </g>
          <g className="bowl__food bowl__food--soup">
            <path d="M8 24c2.5-2.2 9-3.2 16-3.2s13.5 1 16 3.2z" />
            <g className="bowl__tofu">
              <rect x="14.5" y="17" width="5.5" height="5.5" rx="1.2" transform="rotate(-10 17.25 19.75)" />
              <rect x="27.5" y="17.5" width="5.5" height="5.5" rx="1.2" transform="rotate(12 30.25 20.25)" />
            </g>
            <path className="bowl__bar bowl__steam" d="M18.5 13v-5" />
            <path className="bowl__bar bowl__steam" d="M24 15V6.5" />
            <path className="bowl__bar bowl__steam" d="M29.5 13v-5" />
          </g>
        </g>
        <path d="M6 26h36c0 8.3-8 14-18 14S6 34.3 6 26z" />
        <path d="M17 42h14v1.5a1.5 1.5 0 0 1-1.5 1.5h-11a1.5 1.5 0 0 1-1.5-1.5z" />
      </g>
    </svg>
  );
}
