import { t } from '../lib/i18n';
import { setTheme, useTheme } from '../lib/theme';

/** 라이트·다크 스위치 (푸터 오른쪽). 해·달이 양 끝에 있고, 동그라미가 고른 쪽으로 미끄러진다 */
export function ThemeToggle() {
  const dark = useTheme() === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      aria-label={t('다크 모드')}
      className="theme-toggle"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
    >
      <svg className="theme-toggle__icon theme-toggle__sun" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
      </svg>
      <svg className="theme-toggle__icon theme-toggle__moon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" />
      </svg>
      <span className="theme-toggle__knob" />
    </button>
  );
}
