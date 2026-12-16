import { useEffect, useId, useRef, useState } from 'react';
import { t } from '../lib/i18n';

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
    // 브라우저 기본 당겨서 새로고침·튕김을 끄고 직접 그린다 (contain 이면 아이폰에서 끝에서 튕겨 뒤 바탕이 보인다)
    html.style.overscrollBehaviorY = 'none';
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
          <p className="ptr__label">{t(busy ? '불러오는 중' : ready ? '놓으면 새로 불러와요' : '당겨서 새로고침')}</p>
        </div>
      )}
    </div>
  );
}

/**
 * 밥그릇: 그릇 안에서 밥 → 면 → 국이 차례로 솟아올랐다 들어가고, 그릇은 받을 때마다 살짝 눌린다.
 * 당기는 동안부터 불러오는 동안까지 끊기지 않고 계속 돈다 (styles.css .bowl).
 * 꽉 찬 한 색 아이콘: 48 격자에서 채운 막대 굵기 3, 틈·파낸 자리 굵기 2 로 통일한다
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
            <path className="bowl__cut" d="M16.5 19.5l2-1.2M23 16h2M29.5 18.3l2 1.2M20 21.5h2M26 21.5h2" />
          </g>
          <g className="bowl__food bowl__food--noodle">
            <path d="M8 24c0-5.5 7.2-9 16-9s16 3.5 16 9z" />
            <path className="bowl__cut" d="M16 18c1.5 1 3 1 4.5 0s3-1 4.5 0s3 1 4.5 0s3-1 4.5 0M11.5 22c1.5-1 3-1 4.5 0s3 1 4.5 0s3-1 4.5 0s3 1 4.5 0s3-1 4.5 0s3 1 4.5 0" />
          </g>
          <g className="bowl__food bowl__food--soup">
            <path d="M8 24c2.5-2.2 9-3.2 16-3.2s13.5 1 16 3.2z" />
            <path className="bowl__bar bowl__steam" d="M19 16.5v-6" />
            <path className="bowl__bar bowl__steam" d="M24 16.5v-6" />
            <path className="bowl__bar bowl__steam" d="M29 16.5v-6" />
          </g>
        </g>
        <path d="M6 26h36c0 8.3-8 14-18 14S6 34.3 6 26z" />
        <path d="M17 42h14v1.5a1.5 1.5 0 0 1-1.5 1.5h-11a1.5 1.5 0 0 1-1.5-1.5z" />
      </g>
    </svg>
  );
}
