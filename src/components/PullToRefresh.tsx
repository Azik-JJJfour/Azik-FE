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
 * 그림은 Figma AI 로 만든 'JBOB 새로고침 밥그릇 일러스트'에서 가져와 한 그릇에 맞췄다
 */
function Bowl() {
  // 음식이 그릇 앞쪽 테두리 아래로 내려가면 안 보이게 자른다
  const clip = useId();
  return (
    <svg className="bowl" viewBox="24 24 208 208" aria-hidden="true">
      <clipPath id={clip}>
        <path d="M0 0H256V143H222C202 155 165 161 128 161C92 161 55 156 34 143H0Z" />
      </clipPath>
      <g className="bowl__dish">
        <path className="bowl__fill" d="M34 143C33 128 75 117 127 117C180 116 222 128 222 143C222 158 179 169 128 169C77 169 35 158 34 143Z" />
        <path className="bowl__soft" d="M45 141C45 132 82 125 127 125C173 124 210 132 211 142C210 152 173 160 128 160C82 160 46 151 45 141Z" />
        <g clipPath={`url(#${clip})`}>
          <g className="bowl__food bowl__food--rice">
            <g transform="matrix(0.9 0 0 0.9 12.8 32)">
              <path className="bowl__soft" d="M45 120C43 109 49 99 59 95C58 84 67 75 79 74C83 62 94 58 105 61C111 48 127 45 138 53C151 47 166 55 170 65C183 63 195 73 195 85C208 88 214 100 210 111C216 116 215 125 209 131C172 143 83 143 47 131C43 128 42 124 45 120Z" />
              <path className="bowl__line" strokeWidth="6" d="M86 92L90 89M119 72L121 77M151 94L156 92M181 108L184 112M113 111L117 114" />
            </g>
          </g>
          <g className="bowl__food bowl__food--noodle">
            <path className="bowl__line" strokeWidth="5" d="M58 142C69 133 81 150 94 140C107 130 119 133 132 142C145 151 155 149 168 140C181 131 189 135 198 141" />
            <g className="bowl__lift">
              <path className="bowl__line" strokeWidth="7" d="M103 70L216 30M110 81L222 44" />
              <path className="bowl__line" strokeWidth="14" d="M111 140C100 129 122 117 112 102C104 89 109 82 113 72C116 64 121 62 124 69C129 80 119 91 126 103C134 117 124 130 132 143M136 62C128 74 142 85 137 98C131 112 145 122 141 138" />
              <path className="bowl__soft-line" strokeWidth="8" d="M111 140C100 129 122 117 112 102C104 89 109 82 113 72C116 64 121 62 124 69C129 80 119 91 126 103C134 117 124 130 132 143M136 62C128 74 142 85 137 98C131 112 145 122 141 138" />
            </g>
          </g>
          <g className="bowl__food bowl__food--soup">
            <g transform="matrix(0.85 0 0 0.85 19.2 41.85)">
              <path className="bowl__soft bowl__edge" d="M69 112L88 104L105 113L104 126L86 134L69 125V112Z" />
              <path className="bowl__line" strokeWidth="6" d="M69 112L87 121M87 121L105 113M87 121L86 134" />
              <path className="bowl__soft bowl__edge" d="M146 117L164 109L181 117L180 130L163 138L147 130L146 117Z" />
              <path className="bowl__line" strokeWidth="6" d="M146 117L163 125M163 125L181 117M163 125V138" />
              <path className="bowl__line" strokeWidth="7" d="M117 107C116 101 134 100 137 105C141 111 120 114 117 107ZM116 128C115 122 131 120 134 126C137 132 119 135 116 128ZM185 108C187 103 201 107 201 112C200 119 183 115 185 108Z" />
              <path className="bowl__line bowl__steam" strokeWidth="7" d="M91 78C78 66 101 55 90 40" />
              <path className="bowl__line bowl__steam" strokeWidth="7" d="M127 74C113 61 138 47 127 30" />
              <path className="bowl__line bowl__steam" strokeWidth="7" d="M163 79C151 67 174 55 164 42" />
            </g>
          </g>
        </g>
        <path className="bowl__fill" d="M34 143C55 156 92 161 128 161C165 161 202 155 222 143C216 179 188 210 129 212C72 212 42 184 34 143Z" />
        <path className="bowl__fill" d="M99 201C98 207 96 213 99 217C110 222 145 222 157 217C160 214 158 207 156 201H99Z" />
      </g>
    </svg>
  );
}
