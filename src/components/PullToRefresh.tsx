import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';

/** 이만큼(px) 끌어내리면 놓았을 때 새로 불러온다 */
const READY = 64;
/** 손가락이 움직인 거리의 절반만 내려와서 묵직하게 느껴지게 */
const DRAG = 0.5;
const MAX = 96;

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
  const height = busy ? 48 : pull;
  return (
    <div className={`ptr${pull ? ' ptr--dragging' : ''}`} style={{ height }} aria-live="polite">
      {(busy || pull > 0) && (
        <p className="ptr__label">
          {busy ? (
            '불러오는 중'
          ) : (
            <>
              <span className={`ptr__arrow${ready ? ' is-ready' : ''}`}>
                <Icon name="chevron" />
              </span>
              {ready ? '놓으면 새로 불러와요' : '당겨서 새로고침'}
            </>
          )}
        </p>
      )}
    </div>
  );
}
