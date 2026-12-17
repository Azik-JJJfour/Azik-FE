import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { openOrder } from '../api/status';
import type { Cafeteria } from '../api/types';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { STUDENT_TABS, TODAY, useMenus } from './data';
import { RouletteFace, type FaceMood } from './RouletteFace';

/** 움직임 줄이기를 켠 기기에서는 짧게 돈다 */
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** 칸 색 (진한·중간·연한 초록을 돌려 쓴다). 칸 수가 3으로 나눠 1이 남으면(4, 7칸) 마지막 칸이 첫 칸과 같은 색으로 붙어서 중간 색으로 */
const toneOf = (i: number, n: number) => (n % 3 === 1 && n > 1 && i === n - 1 ? 2 : (i % 3) + 1);
/** 판이 도는 시간 (styles.css .roulette__wheel transition 과 같게) */
const SPIN_MS = 3200;
/** 멈춘 뒤 표정: 뱅글뱅글 어지러워하다 → 그 눈을 찌부시켜 감았다가 → 원래 눈으로 뜬다 (멈춘 뒤 언제 바꾸는지) */
const SETTLE: [FaceMood, number][] = [['dizzy', 0], ['blink', 1100], ['wake', 1360]];

/**
 * 식당 룰렛 (홈 배너, 더보기에서 들어온다): 오늘 아직 운영이 남은 식당(운영 중이거나 곧 여는 곳)만 칸에 넣고 돌린다.
 * 다 끝났으면 모든 식당으로 돌리고 그렇다고 알린다. 위에 안내·결과, 가운데 룰렛판, 아래 버튼을 한 화면에 둔다
 * (버튼은 다른 화면처럼 아래 탭 바로 위에 붙어서 폰 높이가 낮아도 가려지지 않는다)
 */
export default function RoulettePage() {
  const data = useMenus(TODAY);
  const all = data?.cafeterias ?? [];
  const left = all.filter((c) => openOrder(c) !== '2');
  const list: Cafeteria[] = left.length ? left : all;
  const [turn, setTurn] = useState(0); // 지금까지 돈 각도 (계속 더해야 매번 같은 방향으로 돈다)
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState<Cafeteria | null>(null);
  const [face, setFace] = useState<FaceMood>('idle');
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const clearLater = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearLater, []);
  const seg = 360 / Math.max(list.length, 1);

  function spin() {
    if (spinning || !list.length) return;
    const i = Math.floor(Math.random() * list.length);
    // 바늘은 위(0도)에 있다. i번째 칸 가운데가 위로 오게 돌린다 (칸 안에서 조금씩 흔들어 매번 같은 자리에 서지 않게)
    const wobble = (Math.random() - 0.5) * seg * 0.6;
    const target = 360 - (i + 0.5) * seg + wobble;
    const next = turn - (turn % 360) + 360 * (reduced() ? 1 : 5) + target;
    const quick = reduced();
    clearLater(); // 지난번 멈춘 뒤 표정이 아직 남았으면 지운다
    setPicked(null);
    setSpinning(true);
    setTurn(next);
    setFace(quick ? 'idle' : 'roll'); // 도는 동안 가운데 제밥이 눈동자가 굴러간다
    later(() => {
      setSpinning(false);
      setPicked(list[i]);
      // 멈추면 어지러워하다가 눈을 감았다 뜬다
      if (!quick) SETTLE.forEach(([f, ms]) => later(() => setFace(f), ms));
    }, quick ? 400 : SPIN_MS);
  }

  // 칸마다 색을 칠하고 칸 사이에 흰 선을 긋는다
  const gap = list.length > 1 ? 0.8 : 0;
  const gradient = list
    .map((_, i) => {
      const from = i * seg;
      const to = (i + 1) * seg;
      return `var(--wheel-${toneOf(i, list.length)}) ${from}deg ${to - gap}deg, var(--bg) ${to - gap}deg ${to}deg`;
    })
    .join(', ');

  return (
    <div className="screen">
      <TopBar title={t('식당 룰렛')} backTo="/" />
      <div className="screen__body roulette">
        <div className="roulette__head" aria-live="polite">
          {picked ? (
            <>
              <p className="roulette__eyebrow">{t('오늘은 여기 어때요?')}</p>
              <p className="roulette__pick">{tr(picked.name, picked.name_tr)}</p>
            </>
          ) : (
            <>
              <p className="roulette__eyebrow">{left.length ? t('오늘 아직 운영이 남은 식당 중에서 골라요') : t('오늘 운영은 모두 끝났어요')}</p>
              <p className="roulette__pick roulette__pick--idle">{t('어디 갈지 정해 볼까요?')}</p>
            </>
          )}
        </div>
        <div className="roulette__stage">
          <span className="roulette__pin" aria-hidden="true" />
          <div
            className={`roulette__wheel${reduced() ? ' roulette__wheel--quick' : ''}`}
            style={{ background: list.length ? `conic-gradient(${gradient})` : 'var(--surface)', transform: `rotate(${turn}deg)` }}
            aria-hidden="true"
          >
            {list.map((c, i) => (
              <span key={c.id} className={`roulette__label roulette__label--${toneOf(i, list.length)}`} style={{ transform: `rotate(${(i + 0.5) * seg}deg)` }}>
                {tr(c.name, c.name_tr)}
              </span>
            ))}
          </div>
          <span className="roulette__hub" aria-hidden="true">
            <RouletteFace mood={face} rollMs={SPIN_MS} />
          </span>
        </div>
      </div>
      <div className={`bottom-cta roulette__cta${picked ? ' roulette__cta--two' : ''}`}>
        <button type="button" className={`btn ${picked ? 'btn--outline' : 'btn--primary'}`} disabled={spinning || !list.length} onClick={spin}>
          {t(spinning ? '돌리는 중' : picked ? '다시 돌리기' : '돌리기')}
        </button>
        {picked && (
          <Link to={`/cafeterias/${picked.id}`} className="btn btn--primary">
            {t('오늘 메뉴 보기')}
          </Link>
        )}
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
