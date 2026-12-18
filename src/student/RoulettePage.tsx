import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { openOrder } from '../api/status';
import type { Cafeteria } from '../api/types';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { STUDENT_TABS, TODAY, cafeteriaMark, useMenus } from './data';
import { RouletteFace, type FaceMood } from './RouletteFace';
import { RouletteParty } from './RouletteParty';

/** 움직임 줄이기를 켠 기기에서는 짧게 돈다 */
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** 칸 색: 초록(1)과 흰색(2)을 번갈아 쓴다. 칸 수가 홀수면 마지막 칸이 첫 칸(초록)과 붙어서 중간 초록(3)으로 */
const toneOf = (i: number, n: number) => (n % 2 === 1 && n > 1 && i === n - 1 ? 3 : (i % 2) + 1);
/** 판이 도는 시간 (styles.css .roulette__wheel transition 과 같게) */
const SPIN_MS = 3200;
/** 멈춘 뒤 표정: 눈을 찌부시켜 깜빡 감았다가 → 가운데를 보며 뜬다 (멈춘 뒤 언제 바꾸는지) */
const SETTLE: [FaceMood, number][] = [['blink', 120], ['wake', 300]];
/** 멈춘 뒤 꽃가루가 터지고 식당 제밥이가 튀어나오는 때 (눈을 깜빡 뜨는 것과 같이) */
const PARTY_MS = 300;

/**
 * 식당 룰렛 (홈 배너, 더보기에서 들어온다): 지금 운영 중인 식당만 칸에 넣고 돌린다.
 * 운영 중인 곳이 없으면 오늘 곧 여는 식당으로, 그것도 없으면(오늘 다 끝났으면) 모든 식당으로 돌리고 그렇다고 알린다. 위에 안내·결과, 가운데 룰렛판, 아래 버튼을 한 화면에 둔다
 * (버튼은 다른 화면처럼 아래 탭 바로 위에 붙어서 폰 높이가 낮아도 가려지지 않는다)
 */
export default function RoulettePage() {
  const data = useMenus(TODAY);
  const all = data?.cafeterias ?? [];
  const openNow = all.filter((c) => openOrder(c) === '0');
  const soon = all.filter((c) => openOrder(c).startsWith('1'));
  const list: Cafeteria[] = openNow.length ? openNow : soon.length ? soon : all;
  // 아래 큰 글씨(어디 갈지 정해 볼까요?)와 이어서 한 문장으로 읽힌다
  const scope = openNow.length ? '지금 운영 중인 식당 중에서' : soon.length ? '오늘 곧 여는 식당 중에서' : '오늘 운영은 모두 끝났어요';
  const [turn, setTurn] = useState(0); // 지금까지 돈 각도 (계속 더해야 매번 같은 방향으로 돈다)
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState<Cafeteria | null>(null);
  const [face, setFace] = useState<FaceMood>('idle');
  const [party, setParty] = useState(0); // 몇 번째 축하인지 (뽑을 때마다 새로 터지게 key 로 쓴다. 0 이면 안 보인다)
  const last = useRef<number | null>(null); // 지난번에 뽑힌 식당 id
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
    // 같은 식당이 연달아 나오면 고장 난 것처럼 보여서, 칸이 둘 이상이면 지난번 식당은 빼고 나머지에서 똑같은 확률로 뽑는다
    const pool = list.map((_, k) => k).filter((k) => list.length < 2 || list[k].id !== last.current);
    const i = pool[Math.floor(Math.random() * pool.length)];
    last.current = list[i].id;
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
    setParty(0);
    later(() => {
      setSpinning(false);
      setPicked(list[i]);
      // 멈추면 눈을 깜빡 감았다 뜬다
      if (quick) return;
      SETTLE.forEach(([f, ms]) => later(() => setFace(f), ms));
      later(() => setParty((n) => n + 1), PARTY_MS); // 꽃가루와 뽑힌 식당 제밥이
    }, quick ? 400 : SPIN_MS);
  }

  // 칸마다 색을 칠한다 (초록·흰색이 번갈아 나와서 칸 사이 선은 긋지 않는다)
  const gradient = list.map((_, i) => `var(--wheel-${toneOf(i, list.length)}) ${i * seg}deg ${(i + 1) * seg}deg`).join(', ');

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
              <p className="roulette__eyebrow">{t(scope)}</p>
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
                <b className="roulette__mark">{cafeteriaMark(c.name)}</b>
                <span className="roulette__name">{tr(c.name, c.name_tr)}</span>
              </span>
            ))}
          </div>
          <span className="roulette__hub" aria-hidden="true">
            <RouletteFace mood={face} rollMs={SPIN_MS} />
          </span>
          {party > 0 && picked && <RouletteParty key={party} name={picked.name} />}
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
