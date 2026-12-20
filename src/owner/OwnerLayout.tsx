import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api, USING_MOCK } from '../api/client';
import { MOCK_LOGINS } from '../api/mock';
import { dailyOnly } from '../api/status';
import { kstDate } from '../api/time';
import { ApiError, type CafeteriaMenus } from '../api/types';
import { TabBar, TopBar } from '../components/ui';
import { setOwnerHomeIcon } from '../lib/homeIcon';
import { PushAsk } from '../components/PushAsk';
import { refreshPush, setOwnerPush, shouldAskPush } from '../lib/push';
import { keepFresh } from '../lib/refresh';
import { isIos, markA2hsDone, markA2hsLater, shouldAskA2hs } from './a2hs';
import A2hsSheet from './A2hsSheet';
import { ownerHome, ownerTabs, useOwner, type OwnerCtx } from './context';
import { UnseenNews } from './NewsSheet';
import { clearSession, loadSession } from './session';

/** 로그인한 식당만 들어오는 화면들의 틀 */
export default function OwnerLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState(loadSession);
  const firstLogin = !!(location.state as { firstLogin?: boolean } | null)?.firstLogin;
  // 새로고침하면 다시 뜨지 않게 로그인 표시를 지운다
  useEffect(() => {
    if (firstLogin) navigate(location.pathname + location.search, { replace: true });
  }, [firstLogin, navigate, location.pathname, location.search]);
  // 아직 홈 화면에 추가하지 않았으면 '홈 화면에 추가' 안내를 먼저, 닫은 뒤에 안 본 JBOB 소식을
  const [a2hs, setA2hs] = useState(shouldAskA2hs);
  // 그다음 처음 한 번 알림 켜기 (#285), 그 뒤에 소식
  const [askPush, setAskPush] = useState(() => shouldAskPush('owner'));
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
  const menuFixed = !!session?.cafeteria.menu_fixed;
  const reload = useCallback(async () => {
    if (cafeteriaId == null) return;
    try {
      const res = await api.getMenus({ cafeteria_id: cafeteriaId });
      const menus = res.days[0]?.cafeterias[0];
      // 1호관 고정 메뉴는 빼고 정식만 (품절 관리, 오늘 메뉴 모두)
      setToday(menus ? dailyOnly(menus, menuFixed) : null);
      loadedDate.current = res.days[0]?.date ?? '';
      setDate(loadedDate.current);
    } catch (e) {
      failMessage(e);
    }
  }, [cafeteriaId, menuFixed, failMessage]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- 서버에서 불러와 맞추는 effect라 괜찮다
    reload();
    // 밤새 켜 둔 폰에 어제 메뉴가 남지 않게 한다. 보고 있을 때는 날짜가 바뀐 경우에만 다시 불러온다
    // (1분마다 무조건 부르면 방금 누른 품절이 옛 응답으로 잠깐 되돌아갈 수 있다)
    return keepFresh(reload, () => {
      if (loadedDate.current !== kstDate()) reload();
    });
  }, [reload]);

  // 켜 둔 식당 알림의 토큰을 서버에 다시 알린다 (#253, 토큰은 가끔 바뀐다)
  useEffect(() => {
    if (cafeteriaId != null) refreshPush(true);
  }, [cafeteriaId]);

  // 이 화면에서 홈 화면에 추가하면 학생용 대신 로그인한 식당 아이콘이 붙게.
  // 아이폰은 바로가기가 로그인 링크(PIN 화면)로 열리게 한다 (홈 화면 앱이 Safari 로그인 정보를 못 쓴다). 링크를 모르는 예전 로그인은 /owner 로
  const cafeteriaName = session?.cafeteria.name;
  const slug = session?.slug;
  useEffect(() => {
    if (cafeteriaName != null) return setOwnerHomeIcon(cafeteriaName, { startUrl: isIos() && slug ? `/owner/login/${slug}` : undefined });
  }, [cafeteriaName, slug]);

  if (!session) return <LoggedOut />;

  const ctx: OwnerCtx = { cafeteria: session.cafeteria, today, date, reload, setToday, failMessage, logout };
  return (
    <>
      <Outlet context={ctx} />
      {a2hs && (
        <A2hsSheet
          title="홈 화면에 추가해두세요"
          desc={
            isIos()
              ? '아이폰은 PIN 화면에서 추가해야 아이콘으로 바로 열려요. 예전에 추가한 아이콘이 있으면 지우고 다시 추가해 주세요'
              : '다음부터 앱처럼 아이콘을 눌러 바로 열려요'
          }
          later={{
            label: '다음에',
            onClick: () => {
              markA2hsLater();
              setA2hs(false);
            },
          }}
          primary={{
            label: '방법 보기',
            onClick: () => {
              markA2hsDone();
              setA2hs(false);
              navigate('/owner/install');
            },
          }}
        />
      )}
      {askPush && (
        <PushAsk
          who="owner"
          ready={!a2hs}
          enable={() => setOwnerPush(true)}
          onClose={() => setAskPush(false)}
          text={{
            title: '알림을 켜 두세요',
            desc: '끼니 리포트가 생기거나, 끼니 시작 30분·15분 전까지 메뉴를 안 올렸을 때 알려 드려요. 끄고 싶으면 오른쪽 위 더보기 › 알림 받기에서 끌 수 있어요',
            later: '다음에',
            on: '알림 켜기',
            doneTitle: '알림을 켰어요',
            doneDesc: '끄고 싶으면 오른쪽 위 더보기 › 알림 받기에서 끌 수 있어요',
            ok: '확인',
            denied: '알림을 허용해야 받을 수 있어요. 휴대폰 설정에서 JBOB 알림을 허용해 주세요',
            failed: '알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요',
          }}
        />
      )}
      <UnseenNews key={session.cafeteria.name} cafeteria={session.cafeteria.name} waiting={a2hs || askPush} />
    </>
  );
}

/** /owner 로 들어오면 지금 시간에 맞는 첫 화면으로 보낸다 */
export function OwnerIndex() {
  const { cafeteria } = useOwner();
  return <Navigate to={ownerHome(cafeteria)} replace />;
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
            <p className="section-label">시연용 링크 (더미 데이터)</p>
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
