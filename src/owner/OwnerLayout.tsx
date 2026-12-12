import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { api, USING_MOCK } from '../api/client';
import { MOCK_LOGINS } from '../api/mock';
import { kstDate } from '../api/time';
import { ApiError, type CafeteriaMenus } from '../api/types';
import { TabBar, TopBar } from '../components/ui';
import { keepFresh } from '../lib/refresh';
import { ownerTabs, useOwner, type OwnerCtx } from './context';
import { clearSession, loadSession } from './session';

/** 로그인한 식당만 들어오는 화면들의 틀 */
export default function OwnerLayout() {
  const navigate = useNavigate();
  const [session, setSession] = useState(loadSession);
  const [today, setToday] = useState<CafeteriaMenus | null>(null);
  const [date, setDate] = useState('');
  const loadedDate = useRef('');

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
    navigate('/owner', { replace: true });
  }, [navigate]);

  const failMessage = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) logout();
      return e instanceof Error ? e.message : '잠시 뒤 다시 해 주세요.';
    },
    [logout],
  );

  const cafeteriaId = session?.cafeteria.id;
  const reload = useCallback(async () => {
    if (cafeteriaId == null) return;
    try {
      const res = await api.getMenus({ cafeteria_id: cafeteriaId });
      setToday(res.days[0]?.cafeterias[0] ?? null);
      loadedDate.current = res.days[0]?.date ?? '';
      setDate(loadedDate.current);
    } catch (e) {
      failMessage(e);
    }
  }, [cafeteriaId, failMessage]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- 서버에서 불러와 맞추는 effect라 괜찮다
    reload();
    // 밤새 켜 둔 폰에 어제 메뉴가 남지 않게 한다. 보고 있을 때는 날짜가 바뀐 경우에만 다시 불러온다
    // (1분마다 무조건 부르면 방금 누른 품절이 옛 응답으로 잠깐 되돌아갈 수 있다)
    return keepFresh(reload, () => {
      if (loadedDate.current !== kstDate()) reload();
    });
  }, [reload]);

  if (!session) return <LoggedOut />;

  const ctx: OwnerCtx = { cafeteria: session.cafeteria, today, date, reload, setToday, failMessage, logout };
  return <Outlet context={ctx} />;
}

function LoggedOut() {
  return (
    <div className="screen">
      <TopBar title="JBOB 식당용" />
      <div className="screen__body">
        <div className="empty">
          <p className="empty__title">식당 전용 링크로 들어와 주세요</p>
          <p>JBOB 팀이 보내드린 링크를 열고 PIN을 누르면 돼요.</p>
        </div>
        {USING_MOCK && (
          <div className="demo-links">
            <p className="section-label">시연용 링크 (가짜 데이터)</p>
            {Object.entries(MOCK_LOGINS).map(([slug, l]) => (
              <Link key={slug} to={`/owner/login/${slug}`} className="menu-row">
                <span>{slug}</span>
                <span className="sub">PIN {l.pin}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** 탭이 있는 식당 화면 아래쪽. 버튼이 있으면 탭 위에 붙인다 */
export function OwnerFoot({ children }: { children?: ReactNode }) {
  const { cafeteria } = useOwner();
  return (
    <div className="foot">
      {children && <div className="bottom-cta">{children}</div>}
      <TabBar tabs={ownerTabs(cafeteria)} />
    </div>
  );
}
