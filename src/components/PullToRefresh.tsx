import { useEffect, useRef, useState } from 'react';
import { t } from '../lib/i18n';
import { pullAll } from '../lib/refresh';
import { reloadIfNewVersion } from '../lib/version';
import { Jebap } from './Jebap';

/** 이만큼(px) 끌어내리면 놓았을 때 새로 불러온다 */
const READY = 80;
/** 손가락이 움직인 거리의 절반만 내려와서 묵직하게 느껴지게 */
const DRAG = 0.5;
const MAX = 112;
/** 응답이 빨라도 이만큼(ms)은 보여 줘서 깜빡이고 사라지지 않게 */
const MIN_BUSY = 1200;
/** 불러오는 동안 화면이 내려가 있는 높이 (제밥이와 글자가 들어갈 자리) */
const BUSY = 72;
/** 새로고침 중에는 제밥이 → 요리사 제밥이 → ai 제밥이가 차례로 통 튀어나온다 */
const CAST = [{}, { chef: true }, { ai: true }] as const;
const SWAP_MS = 600;

/** 손가락이 닿은 곳이 아직 위로 더 올릴 수 있는 칸 안이면(채팅 기록 등) 그 칸을 올리게 둔다 */
function insideScrolled(el: Element | null) {
  for (; el && el !== document.body; el = el.parentElement) {
    const s = getComputedStyle(el);
    if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1 && el.scrollTop > 0) return true;
  }
  return false;
}

/**
 * 당겨서 새로고침: 어느 화면이든 맨 위에서 끌어내렸다 놓으면 걸려 있는 다시 불러오기를 모두 부른다 (터치 화면에서만, App 에 하나).
 * 위쪽 바(헤더)는 그대로 두고 당기는 만큼 본문만 아래로 내려가며, 그 사이에 제밥이(몸통이 돈다)와 글자가 나온다. 불러오는 동안 제밥이가 차례로 바뀐다.
 * '홈 화면에 추가'로 앱처럼 띄우면 브라우저 기본 당겨서 새로고침이 없어서 직접 만든다.
 * 채팅 화면, 창·시트가 열려 있을 때, 옆으로 미는 중(사진·날짜 줄)에는 끼어들지 않는다. 새로고침 중에는 화면을 스크롤할 수 없다
 */
export default function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const [cast, setCast] = useState(0);
  const busyRef = useRef(false);

  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overscrollBehaviorY;
    // 브라우저 기본 당겨서 새로고침·튕김을 끄고 직접 그린다 (contain 이면 아이폰에서 끝에서 튕겨 뒤 바탕이 보인다)
    html.style.overscrollBehaviorY = 'none';
    let start: { x: number; y: number } | null = null;
    let decided = false;
    let moved = 0;

    const onStart = (e: TouchEvent) => {
      // 채팅은 다시 불러올 것이 없고 대화를 올려 보는 화면이라, 식당 PIN 화면은 다시 불러올 것이 없고 숫자판을 누르다 끌리기 쉬워서 뺀다
      const ok =
        !location.pathname.startsWith('/ask') &&
        !location.pathname.startsWith('/owner/login') &&
        window.scrollY <= 0 &&
        !busyRef.current &&
        document.body.style.overflow !== 'hidden' &&
        !insideScrolled(e.target as Element);
      start = ok ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      decided = false;
      moved = 0;
    };
    const onMove = (e: TouchEvent) => {
      // 새로고침 중에는 화면이 위아래로 밀리지 않게 막는다 (내려간 자리가 그대로 있다가 끝나면 올라간다)
      if (busyRef.current) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      // 처음 움직임이 옆이면 옆으로 미는 것(사진·날짜 줄)이라 놓아 준다
      if (!decided && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
        decided = true;
        if (Math.abs(dx) > Math.abs(dy)) {
          start = null;
          setPull(0);
          return;
        }
      }
      moved = window.scrollY > 0 ? 0 : Math.max(0, dy);
      setPull(Math.min(moved * DRAG, MAX));
      // 아래로 끄는 동안은 화면이 같이 튀지 않게
      if (moved > 8 && e.cancelable) e.preventDefault();
    };
    const onEnd = async () => {
      if (!start) return;
      const go = moved * DRAG >= READY;
      start = null;
      moved = 0;
      setPull(0);
      if (!go) return;
      busyRef.current = true;
      setBusy(true);
      try {
        // 새 버전이 배포됐으면 화면 전체를 다시 불러온다 ('새로고침 중'이 뜬 채로 넘어간다). 아니면 데이터만
        if (await reloadIfNewVersion()) return;
        await Promise.all([pullAll(), new Promise((r) => setTimeout(r, MIN_BUSY))]);
      } finally {
        busyRef.current = false;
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

  // 불러오는 동안 제밥이를 차례로 바꾼다
  useEffect(() => {
    if (!busy) return;
    const timer = setInterval(() => setCast((c) => (c + 1) % CAST.length), SWAP_MS);
    return () => {
      clearInterval(timer);
      setCast(0);
    };
  }, [busy]);

  const ready = pull >= READY;
  // 당긴 만큼(불러오는 동안은 BUSY 만큼) 위쪽 바(헤더)는 그대로 두고 본문만 내려가고, 그 사이에 제밥이와 글자가 나온다
  const y = busy ? BUSY : pull;
  useEffect(() => {
    const html = document.documentElement;
    // 위쪽 바 바로 아래부터 (위쪽 바가 없거나 숨은 화면은 맨 위부터)
    const bar = [...document.querySelectorAll('.screen > .topbar')].find((el) => el.getBoundingClientRect().height > 0);
    html.style.setProperty('--ptr-top', `${bar ? bar.getBoundingClientRect().bottom : 0}px`);
    html.style.setProperty('--ptr-y', `${y}px`);
    html.classList.toggle('ptr-on', y > 0);
    html.classList.toggle('ptr-drag', pull > 0);
  }, [y, pull]);

  if (!y) return null;
  const grow = busy ? 1 : Math.min(pull / READY, 1);
  const who = CAST[busy ? cast : 0];
  return (
    <div className={`ptr${pull ? ' ptr--dragging' : ''}`} style={{ height: y }} role="status" aria-live="polite">
      <div className="ptr__inner" style={{ opacity: grow, transform: `scale(${0.7 + 0.3 * grow})` }}>
        <span
          key={busy ? `busy-${cast}` : ready ? 'ready' : 'pull'}
          className={`ptr__jebap${'chef' in who ? ' ptr__jebap--chef' : ''}${ready || busy ? ' is-ready' : ''}`}
        >
          <Jebap {...who} className="jebap--color jebap--alive" />
        </span>
        <span className="ptr__label">{t(busy ? '새로고침 중' : ready ? '놓으면 새로고침' : '당겨서 새로고침')}</span>
      </div>
    </div>
  );
}
