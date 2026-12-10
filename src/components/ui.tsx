import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Ellipsis } from 'lucide-react';

/*
 * 아이콘 메모: 피그마 아이콘 SVG는 이 작업 환경에서 내려받을 수 없어서 모양이 같은 lucide 아이콘으로 대신했다.
 * 피그마에서 SVG로 내보내 src/assets/icons 에 넣으면 components/icons.tsx 한 곳만 바꾸면 된다.
 */

export function TopBar(props: {
  title?: ReactNode;
  brand?: boolean;
  meta?: ReactNode;
  backTo?: string;
  onMore?: () => void;
}) {
  return (
    <header className={`topbar${props.onMore ? ' topbar--menu' : ''}`}>
      {props.backTo && (
        <Link to={props.backTo} className="icon-btn icon-btn--back" aria-label="뒤로">
          <ChevronLeft size={22} strokeWidth={1.75} />
        </Link>
      )}
      {props.brand ? (
        <span className="topbar__brand">JBOB</span>
      ) : (
        <h1 className="topbar__title">{props.title}</h1>
      )}
      {props.meta && <span className="topbar__meta">{props.meta}</span>}
      {props.onMore && (
        <button className="icon-btn" aria-label="더보기" onClick={props.onMore} style={props.meta ? undefined : { marginLeft: 'auto' }}>
          <Ellipsis size={24} strokeWidth={2} />
        </button>
      )}
    </header>
  );
}

export interface TabDef {
  to: string;
  label: string;
  icon: ReactNode;
}

export function TabBar({ tabs, current }: { tabs: TabDef[]; current: string }) {
  return (
    <nav className="tabbar" aria-label="메뉴">
      {tabs.map((t) => (
        <Link key={t.to} to={t.to} className="tabbar__item" aria-current={t.to === current ? 'page' : undefined}>
          {t.icon}
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Segmented<T extends string>(props: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={props.label}>
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="segmented__item"
          aria-pressed={o.value === props.value}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 스낵바: 3.5초 뒤 사라짐. 되돌리기 같은 동작 하나를 붙일 수 있다 */
export function useSnackbar() {
  const [snack, setSnack] = useState<{ text: string; action?: { label: string; run: () => void } } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((text: string, action?: { label: string; run: () => void }) => {
    window.clearTimeout(timer.current);
    setSnack({ text, action });
    timer.current = window.setTimeout(() => setSnack(null), 3500);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const node = snack ? (
    <div className="snackbar" role="status">
      <span>{snack.text}</span>
      {snack.action && (
        <button
          onClick={() => {
            snack.action!.run();
            setSnack(null);
          }}
        >
          {snack.action.label}
        </button>
      )}
    </div>
  ) : null;
  return { show, node };
}

export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function Dialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="overlay overlay--center" onClick={onClose}>
      <div className="dialog" role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export function Placeholder({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p style={{ fontWeight: 700, color: 'var(--ink)', fontSize: 16 }}>{title}</p>
      <p style={{ marginTop: 6 }}>{children ?? '다음 단계에서 만들 화면이에요.'}</p>
    </div>
  );
}
