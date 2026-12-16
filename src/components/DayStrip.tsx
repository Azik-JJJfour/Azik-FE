import { useEffect, useLayoutEffect, useRef } from 'react';
import { lang, t, WEEKDAY_NAMES } from '../lib/i18n';
import { Icon } from './icons';

// 월요일부터
const dowOf = (i: number) => WEEKDAY_NAMES[lang()][(i + 1) % 7];
const weekName = (w: number) => (w === 0 ? t('이번 주') : w === 1 ? t('다음 주') : '');

export interface DayOptions {
  className?: string;
  label?: string;
  disabled?: boolean;
}

/**
 * 월요일부터 7일씩 끊은 날짜 줄. 폰에서는 한 주씩 좌우로 밀어 넘기고, 마우스로는 위쪽 화살표로 넘긴다.
 * 다른 날을 보고 있으면 '오늘' 버튼으로 바로 돌아온다.
 * 다른 주로 넘기면 onWeek(주 번호)를 불러 그 주의 날을 고르게 한다.
 */
export function DayStrip(props: {
  days: string[];
  today: string;
  picked: string;
  onPick: (date: string) => void;
  onWeek: (week: number) => void;
  /** 날짜마다 덧붙일 class·aria-label·disabled */
  day?: (date: string) => DayOptions;
  /** 주 이름 옆에 덧붙일 말 (예: ', 1일 등록됨') */
  weekNote?: (dates: string[]) => string;
  /** 날짜 아래 점 (등록됨 표시) */
  dot?: boolean;
}) {
  const { days, today, picked, onPick, onWeek, day, weekNote, dot } = props;
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const pickedWeek = Math.floor(days.indexOf(picked) / 7);
  const ref = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);

  // 고른 날이 다른 주로 바뀌면 그 주가 보이게 민다 (처음에는 바로, 그 뒤로는 부드럽게)
  useLayoutEffect(() => {
    const el = ref.current;
    const width = (el?.children[0] as HTMLElement | undefined)?.offsetWidth;
    if (!el || !width || pickedWeek < 0) return;
    el.scrollTo({ left: pickedWeek * width, behavior: mounted.current ? 'smooth' : 'instant' });
    mounted.current = true;
  }, [pickedWeek]);

  // 손으로 다른 주로 밀어 넘겼으면 알린다 (스크롤이 멈춘 뒤에 한 번)
  const latest = useRef({ pickedWeek, onWeek });
  useLayoutEffect(() => {
    latest.current = { pickedWeek, onWeek };
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: number | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const width = (el.children[0] as HTMLElement | undefined)?.offsetWidth;
        if (!width) return;
        const week = Math.round(el.scrollLeft / width);
        if (week !== latest.current.pickedWeek) latest.current.onWeek(week);
      }, 120);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      el.removeEventListener('scroll', onScroll);
    };
  }, []);

  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
  const shown = Math.max(pickedWeek, 0);
  const dates = weeks[shown] ?? [];

  return (
    <>
      <div className="days__head">
        <p className="days__label" aria-live="polite">
          {weekName(shown)}
          {weekNote?.(dates)}
          <span>
            {md(dates[0])} – {md(dates[dates.length - 1])}
          </span>
        </p>
        {picked !== today && days.includes(today) && !day?.(today).disabled && (
          <button type="button" className="days__today" onClick={() => onPick(today)}>
            {t('오늘')}
          </button>
        )}
        <button type="button" className="days__nav days__nav--prev" aria-label={t('이전 주')} disabled={shown === 0} onClick={() => onWeek(shown - 1)}>
          <Icon name="chevron" />
        </button>
        <button type="button" className="days__nav" aria-label={t('다음 주')} disabled={shown === weeks.length - 1} onClick={() => onWeek(shown + 1)}>
          <Icon name="chevron" />
        </button>
      </div>
      <div ref={ref} className="days">
        {weeks.map((list, w) => (
          <div key={list[0]} className="days__week" role="group" aria-label={t('{week} 날짜', { week: weekName(w) })}>
            {list.map((d, i) => {
              const o = day?.(d) ?? {};
              return (
                <button
                  key={d}
                  type="button"
                  className={`week__day${d === today ? ' week__day--today' : ''}${o.className ? ` ${o.className}` : ''}`}
                  aria-pressed={d === picked}
                  aria-current={d === today ? 'date' : undefined}
                  aria-label={o.label}
                  disabled={o.disabled}
                  onClick={() => onPick(d)}
                >
                  {dowOf(i)}
                  <span className="week__date">{Number(d.slice(8))}</span>
                  {dot && <span className="dot" />}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
