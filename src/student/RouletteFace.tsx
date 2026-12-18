import { useEffect, useRef } from 'react';

/**
 * 룰렛 가운데 제밥이 얼굴 (피그마 '룰렛' Group 25~33을 이어 붙인 움직임). 색은 원래 색 제밥이(.jebap--color)와 같은 토큰을 써서 다크 모드도 따라간다.
 *  idle: 눈 뜨고 앞을 본다 / roll: 판과 같이 눈동자가 빙글빙글 굴러가다 판이 느려지면 같이 느려진다
 *  blink: 판이 멈추면 눈을 위아래로 찌부시켜 감는다 / wake: 가운데를 보며 다시 눈을 뜬다
 */
export type FaceMood = 'idle' | 'roll' | 'blink' | 'wake';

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
    // 다시 뜬 눈은 가운데를 본다 (굴러가다 멈춘 자리를 지운다)
    if (mood === 'idle' || mood === 'wake') [left, right].forEach((r) => r.current?.removeAttribute('transform'));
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
      <g className="roulette-face__eyes">
        <ellipse className="roulette-face__white" cx={EYE_L.x} cy={EYE_L.y} rx="15.26" ry="19.37" />
        <ellipse className="roulette-face__white" cx={EYE_R.x} cy={EYE_R.y} rx="15.26" ry="19.37" />
        <ellipse ref={left} className="roulette-face__pupil" cx="64.13" cy="57.78" rx="8.22" ry="10.57" />
        <ellipse ref={right} className="roulette-face__pupil" cx="86.44" cy="58.95" rx="8.22" ry="10.57" />
      </g>
    </svg>
  );
}
