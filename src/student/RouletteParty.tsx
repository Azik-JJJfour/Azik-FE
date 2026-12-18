import { useState, type CSSProperties } from 'react';
import { Jebap } from '../components/Jebap';
import { CAFE_SIGNS } from './data';

/** 꽃가루 조각 수와 색 수 (색은 styles.css 의 --confetti-1~5) */
const PIECES = 30;
const COLORS = 5;

/** 꽃가루 한 조각: 판 가운데에서 어느 쪽으로 얼마나 튀어 나가는지, 얼마나 도는지 (판 폭 기준 %) */
const burst = () =>
  Array.from({ length: PIECES }, (_, i) => {
    const angle = (i / PIECES) * Math.PI * 2 + Math.random() * 0.4;
    const far = 30 + Math.random() * 24;
    return {
      x: Math.cos(angle) * far,
      y: Math.sin(angle) * far - 8, // 조금 위로 더 튀게
      spin: (Math.random() - 0.5) * 720,
      delay: Math.random() * 90,
      color: (i % COLORS) + 1,
      round: i % 3 === 0,
    };
  });

/**
 * 룰렛 결과 축하: 판 가운데에서 꽃가루가 터지고 뽑힌 식당 제밥이(간판·뒤집개를 든 요리사 제밥이)가 통 튀어나왔다가 사라진다.
 * 뽑을 때마다 key 를 바꿔 새로 그린다
 */
export function RouletteParty({ name }: { name: string }) {
  const [pieces] = useState(burst);
  const sign = CAFE_SIGNS[name];
  return (
    <div className="roulette-party" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`roulette-party__piece${p.round ? ' roulette-party__piece--round' : ''}`}
          style={{ '--x': p.x, '--y': p.y, '--spin': `${p.spin}deg`, '--delay': `${p.delay}ms`, background: `var(--confetti-${p.color})` } as CSSProperties}
        />
      ))}
      <Jebap sign={sign} chef={!sign} className="jebap--color roulette-party__jebap" />
    </div>
  );
}
