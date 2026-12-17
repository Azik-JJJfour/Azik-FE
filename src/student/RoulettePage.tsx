import { useState } from 'react';
import { Link } from 'react-router-dom';
import { openOrder } from '../api/status';
import type { Cafeteria } from '../api/types';
import { Footer } from '../components/Footer';
import { Jebap } from '../components/Jebap';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { STUDENT_TABS, TODAY, useMenus } from './data';

/** 한 바퀴 돌리는 시간. 움직임 줄이기를 켠 기기에서는 짧게 */
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * 식당 룰렛 (홈 배너에서 들어온다): 오늘 아직 운영이 남은 식당(운영 중이거나 곧 여는 곳)만 칸에 넣고 돌린다.
 * 다 끝났으면 모든 식당으로 돌리고 그렇다고 알린다. 결과가 나오면 그 식당 오늘 메뉴로 바로 간다
 */
export default function RoulettePage() {
  const data = useMenus(TODAY);
  const all = data?.cafeterias ?? [];
  const left = all.filter((c) => openOrder(c) !== '2');
  const list: Cafeteria[] = left.length ? left : all;
  const [turn, setTurn] = useState(0); // 지금까지 돈 각도 (계속 더해야 매번 같은 방향으로 돈다)
  const [spinning, setSpinning] = useState(false);
  const [picked, setPicked] = useState<Cafeteria | null>(null);
  const seg = 360 / Math.max(list.length, 1);

  function spin() {
    if (spinning || !list.length) return;
    const i = Math.floor(Math.random() * list.length);
    // 바늘은 위(0도)에 있다. i번째 칸 가운데가 위로 오게 돌린다 (칸 안에서 조금씩 흔들어 매번 같은 자리에 서지 않게)
    const wobble = (Math.random() - 0.5) * seg * 0.6;
    const target = 360 - (i + 0.5) * seg + wobble;
    const next = turn - (turn % 360) + 360 * (reduced() ? 1 : 5) + target;
    setPicked(null);
    setSpinning(true);
    setTurn(next);
    window.setTimeout(() => {
      setSpinning(false);
      setPicked(list[i]);
    }, reduced() ? 400 : 3200);
  }

  // 칸 색은 배너 색을 돌려 쓴다
  const gradient = list.map((_, i) => `var(--banner-${(i % 4) + 1}) ${i * seg}deg ${(i + 1) * seg}deg`).join(', ');

  return (
    <div className="screen">
      <TopBar title={t('식당 룰렛')} backTo="/" />
      <div className="screen__body roulette">
        <p className="roulette__lead">{left.length ? t('오늘 아직 운영이 남은 식당 중에서 골라요') : t('오늘 운영은 모두 끝났어요')}</p>
        <div className="roulette__stage">
          <span className="roulette__pin" aria-hidden="true" />
          <div
            className={`roulette__wheel${reduced() ? ' roulette__wheel--quick' : ''}`}
            style={{ background: list.length ? `conic-gradient(${gradient})` : 'var(--surface)', transform: `rotate(${turn}deg)` }}
            aria-hidden="true"
          >
            {list.map((c, i) => (
              <span key={c.id} className="roulette__label" style={{ transform: `rotate(${(i + 0.5) * seg}deg)` }}>
                {tr(c.name, c.name_tr)}
              </span>
            ))}
          </div>
          <span className="roulette__hub" aria-hidden="true">
            <Jebap className="jebap--color" />
          </span>
        </div>

        <div className="roulette__result" aria-live="polite">
          {picked && (
            <>
              <p className="roulette__pick">{t('{cafe} 어때요?', { cafe: tr(picked.name, picked.name_tr) })}</p>
              <Link to={`/cafeterias/${picked.id}`} className="btn btn--primary">
                {t('오늘 메뉴 보기')}
              </Link>
            </>
          )}
        </div>
        <button type="button" className={`btn ${picked ? 'btn--outline' : 'btn--primary'}`} disabled={spinning || !list.length} onClick={spin}>
          {t(spinning ? '돌리는 중' : picked ? '다시 돌리기' : '돌리기')}
        </button>
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
