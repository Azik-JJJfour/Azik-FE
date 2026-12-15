import { useEffect, useRef, useState } from 'react';

/** 이만큼(px) 끌어내리면 놓았을 때 새로 불러온다 */
const READY = 72;
/** 손가락이 움직인 거리의 절반만 내려와서 묵직하게 느껴지게 */
const DRAG = 0.5;
const MAX = 104;
/** 불러오는 동안 그릇과 글자가 들어갈 높이 */
const BUSY = 84;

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
        await latest.current.onRefresh();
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
  return (
    <div className={`ptr${pull ? ' ptr--dragging' : ''}`} style={{ height }} aria-live="polite">
      {(busy || pull > 0) && (
        <div className="ptr__inner">
          <Bowl progress={busy ? 1 : pull / READY} state={busy ? 'busy' : ready ? 'ready' : 'pull'} />
          <p className="ptr__label">{busy ? '불러오는 중' : ready ? '놓으면 새로 불러와요' : '당겨서 새로고침'}</p>
        </div>
      )}
    </div>
  );
}

/**
 * 밥그릇: 끌어내리는 만큼 그릇 선이 그려지고(progress 0→1), 다 당기면 밥이 담긴다.
 * 불러오는 동안은 밥 → 면 → 국이 차례로 떨어지고 그릇이 받으면서 살짝 눌린다 (styles.css .bowl)
 */
function Bowl({ progress, state }: { progress: number; state: 'pull' | 'ready' | 'busy' }) {
  const p = Math.min(progress, 1);
  // 받침은 그릇이 거의 다 그려진 뒤에 그린다
  const foot = Math.max(0, (p - 0.6) / 0.4);
  return (
    <svg className={`bowl bowl--${state}`} viewBox="0 0 48 48" aria-hidden="true">
      <g className="bowl__dish">
        <g className="bowl__food bowl__food--rice">
          <path d="M12 26c0-7 5-10.5 12-10.5S36 19 36 26" />
          <path d="M18 21.5l1.5-1M23.5 19.5h1.5M28.5 21l1.5 1M21 24l1-.5M27 24.5h1" />
        </g>
        <g className="bowl__food bowl__food--noodle">
          <path d="M37 4l-14 15M41 7L25 20" />
          <path d="M23 19c-1.5 2.5 1.5 4.5 0 7M25.5 20c-1.5 2.5 1.5 4 0 6" />
          <path d="M12 26c1-3.5 5-3.5 6 0c1-3.5 5-3.5 6 0c1-3.5 5-3.5 6 0c1-3.5 5-3.5 6 0" />
        </g>
        <g className="bowl__food bowl__food--soup">
          <path d="M11 24.5c2-1.5 4-1.5 6.5 0s4.5 1.5 6.5 0s4.5-1.5 6.5 0s4.5 1.5 6.5 0" />
          <rect x="17" y="19" width="4" height="4" rx="0.8" transform="rotate(-12 19 21)" />
          <rect x="26" y="19.5" width="3.5" height="3.5" rx="0.8" transform="rotate(10 27.75 21.25)" />
          <path className="bowl__steam" d="M20 14c-1.5-1.5 1.5-3 0-5M28 14c-1.5-1.5 1.5-3 0-5" />
        </g>
        <path className="bowl__line bowl__body" pathLength={1} style={{ strokeDashoffset: 1 - p }} d="M8 26h32c0 8-7 14-16 14S8 34 8 26z" />
        <path className="bowl__line" pathLength={1} style={{ strokeDashoffset: 1 - foot }} d="M19.5 42.5h9" />
      </g>
    </svg>
  );
}
