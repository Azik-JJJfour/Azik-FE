import { useEffect, useRef } from 'react';

/**
 * 룰렛 가운데 제밥이 얼굴 (피그마 '룰렛' Group 25~33을 이어 붙인 움직임). 색은 원래 색 제밥이(.jebap--color)와 같은 토큰을 써서 다크 모드도 따라간다.
 *  idle: 눈 뜨고 앞을 본다 / roll: 판과 같이 눈동자가 빙글빙글 굴러가다 판이 느려지면 같이 느려진다
 *  dizzy: 뱅글뱅글 눈이 돈다 / blink: 뱅글뱅글 눈을 위아래로 찌부시켜 감는다 / wake: 눈을 뜬다
 */
export type FaceMood = 'idle' | 'roll' | 'dizzy' | 'blink' | 'wake';

/** 흰자 가운데 (오른쪽 눈은 1.17 아래) */
const EYE_L = { x: 63.26, y: 58.37 };
const EYE_R = { x: 86.74, y: 59.54 };
/** 눈동자가 흰자 안에서 굴러가는 반지름 (흰자 15×19, 눈동자 8×11이라 이만큼 움직여도 흰자 밖으로 안 나간다) */
const ROLL_X = 5.5;
const ROLL_Y = 6.5;
/** 판이 도는 동안 눈동자가 도는 바퀴 수 */
const ROLL_TURNS = 6;

export function RouletteFace({ mood, rollMs }: { mood: FaceMood; rollMs: number }) {
  const left = useRef<SVGEllipseElement>(null);
  const right = useRef<SVGEllipseElement>(null);

  // 판이 처음엔 빠르게 돌다 점점 느려지듯(룰렛판 transition 곡선), 눈동자도 빠르게 굴러가다 천천히 멈춘다
  useEffect(() => {
    if (mood !== 'roll') return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = now - start;
      const p = Math.min(t / rollMs, 1);
      const angle = -Math.PI / 2 + Math.PI * 2 * ROLL_TURNS * (1 - (1 - p) ** 3);
      const reach = Math.min(t / 180, 1); // 가운데 보던 눈이 갑자기 튀지 않게 처음엔 조금씩 벌어진다
      const dx = Math.cos(angle) * ROLL_X * reach;
      const dy = Math.sin(angle) * ROLL_Y * reach;
      left.current?.setAttribute('transform', `translate(${dx} ${dy})`);
      right.current?.setAttribute('transform', `translate(${dx} ${dy})`);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mood, rollMs]);

  return (
    <svg className={`roulette-face roulette-face--${mood}`} viewBox="0 0 150 150" aria-hidden="true">
      <circle className="roulette-face__body" cx="75" cy="75" r="75" />
      {mood === 'dizzy' || mood === 'blink' ? (
        <g className="roulette-face__dizzy">
          <ellipse className="roulette-face__white" cx={EYE_L.x} cy={EYE_L.y + 3} rx="15.26" ry="19.37" />
          <ellipse className="roulette-face__white" cx={EYE_R.x} cy={EYE_R.y + 3} rx="15.26" ry="19.37" />
          <g className="roulette-face__spiral" fill="none" strokeWidth="2.17" strokeLinecap="round" strokeLinejoin="round">
            <path d="M88.69 62.54C88.69 62.54 89.35 63.65 88.44 64.74C87.65 65.69 86.29 65.58 85.35 64.84C84.42 64.11 84.29 62.55 84.93 61.12C85.62 59.6 88.55 57.64 91.47 59.69C94.64 61.92 93.39 66.06 92.12 67.66C90.81 69.31 87.56 71.26 83.56 69.14C79.43 66.96 79.66 62.51 80.42 60.23C81.14 58.06 83.97 53.47 90.22 54.35" />
            <path d="M63.24 61.53C63.24 61.53 63.98 62.58 63.17 63.75C62.46 64.75 61.1 64.76 60.1 64.11C59.1 63.45 58.85 61.91 59.37 60.43C59.93 58.86 62.68 56.65 65.77 58.45C69.11 60.4 68.21 64.64 67.08 66.34C65.92 68.09 62.85 70.31 58.68 68.54C54.38 66.71 54.23 62.26 54.8 59.92C55.33 57.7 57.76 52.89 64.06 53.24" />
          </g>
        </g>
      ) : (
        <g className="roulette-face__eyes">
          <ellipse className="roulette-face__white" cx={EYE_L.x} cy={EYE_L.y} rx="15.26" ry="19.37" />
          <ellipse className="roulette-face__white" cx={EYE_R.x} cy={EYE_R.y} rx="15.26" ry="19.37" />
          <ellipse ref={left} className="roulette-face__pupil" cx="64.13" cy="57.78" rx="8.22" ry="10.57" />
          <ellipse ref={right} className="roulette-face__pupil" cx="86.44" cy="58.95" rx="8.22" ry="10.57" />
        </g>
      )}
    </svg>
  );
}
