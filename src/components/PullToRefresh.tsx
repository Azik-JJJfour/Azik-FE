import { useEffect, useId, useRef, useState } from 'react';

/** 이만큼(px) 끌어내리면 놓았을 때 새로 불러온다 */
const READY = 72;
/** 손가락이 움직인 거리의 절반만 내려와서 묵직하게 느껴지게 */
const DRAG = 0.5;
const MAX = 104;
/** 불러오는 동안 그릇과 글자가 들어갈 높이 */
const BUSY = 88;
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
 * 당기는 동안부터 불러오는 동안까지 끊기지 않고 계속 돈다 (styles.css .bowl)
 */
function Bowl() {
  // 음식이 그릇 테두리 아래로 내려가면 안 보이게 자른다
  const clip = useId();
  return (
    <svg className="bowl" viewBox="0 0 48 48" aria-hidden="true">
      <clipPath id={clip}>
        <rect width="48" height="27" />
      </clipPath>
      <g className="bowl__dish">
        <g clipPath={`url(#${clip})`}>
          <g className="bowl__food bowl__food--rice">
            <path className="bowl__soft" d="M9.5 27C9.5 18 15.5 13.5 24 13.5S38.5 18 38.5 27z" />
            <g className="bowl__grains">
              <ellipse cx="17.5" cy="20.5" rx="1.2" ry="0.7" transform="rotate(-35 17.5 20.5)" />
              <ellipse cx="23.5" cy="17.5" rx="1.2" ry="0.7" transform="rotate(10 23.5 17.5)" />
              <ellipse cx="29.5" cy="20" rx="1.2" ry="0.7" transform="rotate(35 29.5 20)" />
              <ellipse cx="21" cy="23.5" rx="1.2" ry="0.7" transform="rotate(-10 21 23.5)" />
              <ellipse cx="27.5" cy="24" rx="1.2" ry="0.7" transform="rotate(20 27.5 24)" />
            </g>
          </g>
          <g className="bowl__food bowl__food--noodle">
            <path className="bowl__soft" d="M9.5 27c1-5 6-7 14.5-7s13.5 2 14.5 7z" />
            <path className="bowl__thin" d="M14 25c1.5-1.6 3-1.6 4.5 0s3 1.6 4.5 0s3-1.6 4.5 0s3 1.6 4.5 0" />
            <g className="bowl__lift">
              <path className="bowl__thin" d="M24.5 14.5c-1.6 2.4 1.2 4.4-.4 6.8M27.2 15.2c1.4 2.3-1.1 4 .4 6.3" />
              <path className="bowl__stick" d="M37 3.5L24.5 14.5M40.5 6L27.2 15.2" />
            </g>
          </g>
          <g className="bowl__food bowl__food--soup">
            <ellipse className="bowl__soft" cx="24" cy="24" rx="15" ry="3.2" />
            <circle className="bowl__thin" cx="18.5" cy="23.6" r="1.2" />
            <circle className="bowl__thin" cx="26" cy="22.9" r="1.2" />
            <circle className="bowl__thin" cx="30.5" cy="24.6" r="1.2" />
            <path className="bowl__steam" d="M19.5 18c-1.6-1.8 1.6-3.4 0-5.5" />
            <path className="bowl__steam" d="M24 16.5c-1.6-1.8 1.6-3.4 0-5.5" />
            <path className="bowl__steam" d="M28.5 18c-1.6-1.8 1.6-3.4 0-5.5" />
          </g>
        </g>
        <path className="bowl__solid" d="M7.5 27h33c0 8.3-7.4 14-16.5 14S7.5 35.3 7.5 27z" />
        <rect className="bowl__solid" x="5.5" y="25" width="37" height="4" rx="2" />
        <rect className="bowl__solid" x="18.5" y="39.5" width="11" height="3.5" rx="1.75" />
        <path className="bowl__shine" d="M12.5 31.5c.9 2.6 2.8 4.6 5.2 5.8" />
      </g>
    </svg>
  );
}
