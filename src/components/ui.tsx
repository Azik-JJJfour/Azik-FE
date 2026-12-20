import { useCallback, useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { t } from '../lib/i18n';
import { Icon, type IconName } from './icons';
import { BrandIcon } from './BrandIcon';

export function TopBar(props: {
  title?: ReactNode;
  brand?: boolean;
  meta?: ReactNode;
  backTo?: string;
  closeTo?: string;
  onMore?: () => void;
  /** 오른쪽 끝에 붙일 버튼 (홈의 언어 선택) */
  action?: ReactNode;
}) {
  const lead = props.backTo ?? props.closeTo;
  const navigate = useNavigate();
  return (
    <header className={`topbar${props.onMore ? ' topbar--menu' : ''}`}>
      {lead && (
        <Link
          to={lead}
          className="icon-btn icon-btn--lead"
          aria-label={t(props.backTo ? '뒤로' : '닫기')}
          // 앱 안에서 넘어왔으면 바로 전 화면으로 돌아간다 (주간 메뉴 → 식당 → 뒤로 = 주간 메뉴). 링크로 바로 들어왔으면 lead 로
          onClick={(e) => {
            if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) {
              e.preventDefault();
              navigate(-1);
            }
          }}
        >
          <Icon name={props.backTo ? 'back' : 'close'} />
        </Link>
      )}
      {props.brand ? (
        <span className="topbar__brand">
          <BrandIcon />
          JBOB
        </span>
      ) : (
        <h1 className="topbar__title">{props.title}</h1>
      )}
      {props.meta && <span className="topbar__meta">{props.meta}</span>}
      {props.onMore && (
        <button className="icon-btn" aria-label={t('더보기')} onClick={props.onMore} style={props.meta ? undefined : { marginLeft: 'auto' }}>
          <Icon name="more" />
        </button>
      )}
      {props.action}
    </header>
  );
}

export interface TabDef {
  to: string;
  label: string;
  icon: IconName;
  /** 이 탭 안의 하위 화면 주소 (더보기 → AI 연결 방법 등) */
  also?: string[];
}

/**
 * 지금 주소가 탭 주소(또는 그 탭의 하위 화면)로 시작하면 그 탭을 켠다 ('/'는 정확히 같을 때만).
 * wideOnly: 폰에서는 숨기고 태블릿·노트북에서만 메뉴로 보인다 (식당 상세처럼 폰에서는 탭이 없는 화면)
 * action: 웹 위쪽 메뉴의 '더보기' 옆에 붙일 버튼
 */
export function TabBar({ tabs, wideOnly, action }: { tabs: TabDef[]; wideOnly?: boolean; action?: ReactNode }) {
  const { pathname } = useLocation();
  const on = (tab: TabDef) =>
    (tab.to === '/' ? pathname === '/' : pathname.startsWith(tab.to)) || (tab.also ?? []).some((p) => pathname.startsWith(p));
  return (
    <nav className={`tabbar${wideOnly ? ' tabbar--wide' : ''}`} aria-label={t('메뉴')}>
      {/* 태블릿·노트북 메뉴 맨 앞의 JBOB. 누르면 첫 탭(홈)으로 간다. 폰에서는 숨김 */}
      <Link to={tabs[0].to} className="tabbar__brand">
        <BrandIcon />
        JBOB
      </Link>
      {tabs.map((tab) => (
        <Link key={tab.to} to={tab.to} className="tabbar__item" aria-current={on(tab) ? 'page' : undefined}>
          <Icon name={tab.icon} />
          {t(tab.label)}
        </Link>
      ))}
      {/* 웹 위쪽 메뉴의 오른쪽 끝 (학생 화면의 언어 선택). 폰·태블릿에서는 숨김 */}
      {action && <div className="tabbar__action">{action}</div>}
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
          data-track={o.value}
          aria-pressed={o.value === props.value}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 스낵바: 3.5초 뒤 사라짐. 되돌리기 같은 동작 하나를 붙일 수 있다. bottom 은 화면 아래에서 띄울 높이 */
export function useSnackbar(bottom = 104) {
  const [snack, setSnack] = useState<{ text: string; action?: { label: string; run: () => void } } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((text: string, action?: { label: string; run: () => void }) => {
    window.clearTimeout(timer.current);
    setSnack({ text, action });
    timer.current = window.setTimeout(() => setSnack(null), 3500);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const node = snack ? (
    <div className="snackbar" role="status" style={{ bottom }}>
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

/** 사진 올리기: 카메라로 찍을지 갤러리에서 고를지 먼저 묻는다.
 *  안드로이드는 capture 없는 file input 을 갤러리로만 열어서, 카메라용 input(capture)을 따로 둔다 */
export function usePhotoPicker(onFiles: (files: File[]) => void) {
  const [open, setOpen] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const album = useRef<HTMLInputElement>(null);
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.currentTarget.files ?? [])];
    e.currentTarget.value = ''; // 같은 사진을 다시 골라도 onChange 가 불리게
    onFiles(files);
  };
  const choose = (input: HTMLInputElement | null) => {
    setOpen(false);
    input?.click();
  };
  const node = (
    <>
      <input ref={camera} type="file" accept="image/jpeg,image/png" capture="environment" hidden onChange={pick} />
      <input ref={album} type="file" accept="image/jpeg,image/png" multiple hidden onChange={pick} />
      {open && (
        <Sheet onClose={() => setOpen(false)}>
          <h2 className="sheet__title">사진 올리기</h2>
          <div className="actions">
            <button type="button" className="btn btn--outline" onClick={() => choose(album.current)}>
              갤러리에서 선택
            </button>
            <button type="button" className="btn btn--primary" onClick={() => choose(camera.current)}>
              카메라로 촬영
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
  return { open: () => setOpen(true), node };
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
