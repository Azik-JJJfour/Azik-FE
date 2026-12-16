import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { LANGS, setLang, t, useLang, type Lang } from '../lib/i18n';
import { track } from '../lib/analytics';
import { Icon } from './icons';

/**
 * 지구본이 붙은 언어 선택 (홈 위쪽·더보기). 누르면 아래로 목록이 펼쳐지고, 고른 언어에 체크가 붙는다.
 * compact: 지구본만 (웹 위쪽 메뉴의 '더보기' 옆)
 */
export function LangPicker({ compact }: { compact?: boolean }) {
  const current = useLang();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  // 열리면 지금 언어에 포커스, 바깥을 누르면 닫기
  useEffect(() => {
    if (!open) return;
    items.current[LANGS.findIndex((l) => l.value === current)]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, current]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const pick = (l: Lang) => {
    setLang(l);
    track('lang_change', { lang: l });
    close();
  };
  const onMenuKey = (e: KeyboardEvent) => {
    const i = items.current.indexOf(document.activeElement as HTMLButtonElement);
    const n = LANGS.length;
    const next = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      items.current[next]?.focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      close();
    }
  };

  return (
    <div className={`lang-select${compact ? ' lang-select--compact' : ''}`} ref={root}>
      <button
        ref={trigger}
        type="button"
        className="lang-select__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('언어')} · Language: ${LANGS.find((l) => l.value === current)?.label}`}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        {!compact && (
          <>
            <span>{LANGS.find((l) => l.value === current)?.label}</span>
            <span className="lang-select__caret">
              <Icon name="chevron" />
            </span>
          </>
        )}
      </button>
      {open && (
        <div className="lang-select__menu" role="menu" aria-label={`${t('언어')} · Language`} onKeyDown={onMenuKey}>
          {LANGS.map((l, i) => (
            <button
              key={l.value}
              ref={(el) => {
                items.current[i] = el;
              }}
              type="button"
              role="menuitemradio"
              aria-checked={l.value === current}
              lang={l.value}
              className="lang-select__item"
              onClick={() => pick(l.value)}
            >
              <span>{l.label}</span>
              {l.value === current && <Icon name="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
