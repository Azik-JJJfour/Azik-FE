import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { ApiError } from '../api/types';
import { Sheet } from '../components/ui';
import { setOwnerHomeIcon } from '../lib/homeIcon';
import A2hsSheet from './A2hsSheet';
import { a2hsSteps, markA2hsDone, markA2hsLater, shouldAskA2hsOnLogin } from './a2hs';
import { ownerHome } from './context';
import { loadSession, saveSession } from './session';

const LEN = 6;
/** 서버(Azik-BE owner.py)는 PIN을 5번 틀리면 5분 잠근다. 잠기면 이 시간 동안 입력칸을 막고 남은 시간을 보여준다 */
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60_000;
const lockKey = (slug: string) => `jbob-pin-lock:${slug}`;

/** 새로 고쳐도 잠금 화면이 이어지게 브라우저에 남긴 풀리는 시각 */
function readLock(slug: string): number {
  try {
    const until = Number(localStorage.getItem(lockKey(slug)));
    return until > Date.now() ? until : 0;
  } catch {
    return 0;
  }
}

function writeLock(slug: string, until: number) {
  try {
    if (until) localStorage.setItem(lockKey(slug), String(until));
    else localStorage.removeItem(lockKey(slug));
  } catch {
    /* 저장이 막힌 브라우저에서는 이 화면을 여는 동안만 */
  }
}

/** 남은 시간 "4:59" */
const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'PIN이 맞지 않아요. 다시 눌러주세요';
    if (e.status === 429) return '여러 번 틀려서 5분 동안 잠겼어요';
    if (e.status === 404) return '없는 식당 링크예요. 링크를 다시 확인해 주세요';
  }
  return '연결이 안 돼요. 잠시 뒤 다시 눌러주세요';
}

/**
 * R1 식당 로그인: 식당 전용 링크(/owner/login/:slug) + PIN 6자리.
 * 6칸 위에 보이지 않는 숫자 입력칸을 겹쳐 두어, 칸을 누르면 휴대폰 숫자 키보드가 올라온다 (붙여넣기·PC 키보드도 된다).
 * 틀린 횟수를 점과 글로 보여주고, 5번 틀려 잠기면 5분 동안 입력칸을 막고 남은 시간을 보여준다.
 * 서버가 남은 횟수(remaining)를 주면 그 값을, 안 주면(지금 서버) 이 화면에서 틀린 횟수를 쓴다 (Azik-BE #33)
 */
export default function OwnerLogin() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  // 아이폰은 이 화면에서 홈 화면에 추가해야 바로가기가 이 로그인 링크로 열린다 (a2hs.ts).
  // ?add=1: 식당 화면의 '홈 화면에 추가하기'에서 왔다. 로그인돼 있어도 넘어가지 않고 안내한다
  const addMode = useSearchParams()[0].has('add');
  const [a2hs, setA2hs] = useState(() => addMode || shouldAskA2hsOnLogin());
  const [name, setName] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [lockedUntil, setLockedUntil] = useState(() => readLock(slug));
  /** 이 화면에서 틀린 횟수 */
  const [fails, setFails] = useState(0);
  /** 서버가 알려준 남은 횟수 (안 알려주면 null) */
  const [remaining, setRemaining] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const locked = lockedUntil > now;

  // 잠겨 있는 동안 1초마다 남은 시간을 바꾸고, 풀리면 입력칸을 다시 연다
  useEffect(() => {
    if (!lockedUntil) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t < lockedUntil) return;
      setLockedUntil(0);
      setError('');
      writeLock(slug, 0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }, 1000);
    return () => clearInterval(timer);
  }, [lockedUntil, slug]);

  // 링크만으로 어느 식당인지 보여준다 (GET /api/owner/cafeterias/{slug})
  useEffect(() => {
    api
      .getOwnerCafeteriaName(slug)
      .then((r) => {
        // 이 링크로 만든 홈 화면 바로가기로 열었을 때, 이미 이 식당으로 로그인돼 있으면 PIN 없이 바로 들어간다
        const session = loadSession();
        if (session?.cafeteria.name === r.name && !session.slug) saveSession({ ...session, slug }); // 예전에 로그인한 폰도 링크를 기억해 둔다
        if (session?.cafeteria.name === r.name && !addMode) navigate(ownerHome(session.cafeteria), { replace: true });
        else setName(r.name);
      })
      .catch((e) => setError(errorText(e)));
  }, [slug, navigate, addMode]);

  // 이 화면에서 홈 화면에 추가하면 그 식당 아이콘이 붙고, 바로가기는 이 로그인 링크로 열린다
  useEffect(() => {
    if (name) return setOwnerHomeIcon(name, { startUrl: `/owner/login/${slug}` });
  }, [name, slug]);

  async function type(value: string) {
    if (busy || locked) return;
    // 숫자만 6자리까지 (붙여넣은 '123 456' 같은 것도 받는다)
    const next = value.replace(/\D/g, '').slice(0, LEN);
    setError('');
    setPin(next);
    if (next.length < LEN) return;
    setBusy(true);
    try {
      const session = await api.login(slug, next);
      saveSession({ ...session, slug });
      navigate(ownerHome(session.cafeteria), { replace: true, state: { firstLogin: true } });
    } catch (e) {
      setError(errorText(e));
      setPin('');
      const lock = () => {
        const until = Date.now() + LOCK_MS;
        setLockedUntil(until);
        setNow(Date.now());
        writeLock(slug, until);
        setFails(0);
        setRemaining(null);
      };
      if (e instanceof ApiError && e.status === 429) lock();
      else if (e instanceof ApiError && e.status === 401) {
        const left = (e.data as { remaining?: unknown } | undefined)?.remaining;
        const count = fails + 1;
        // 서버는 5번째로 틀린 순간 잠근다. 남은 횟수가 0이거나 여기서 5번 틀렸으면 바로 잠금 화면으로
        if (left === 0 || (typeof left !== 'number' && count >= MAX_FAILS)) lock();
        else {
          setFails(count);
          setRemaining(typeof left === 'number' ? left : null);
        }
      }
    } finally {
      setBusy(false);
      // 틀렸으면 바로 다시 칠 수 있게 커서를 돌려놓는다
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  return (
    <div className="screen">
      <div className="pin">
        <p className="pin__kicker">JBOB 식당용</p>
        <h1 className="pin__title">
          {name && (
            <>
              {name} 식당
              <br />
            </>
          )}
          PIN 6자리를 눌러주세요
        </h1>

        <label className="pin__field">
          <span className={`pin__boxes${locked ? ' pin__boxes--locked' : error ? ' pin__boxes--error' : ''}`} aria-hidden="true">
            {Array.from({ length: LEN }, (_, i) => (
              <span key={i} className={`pin__box${i < pin.length ? ' pin__box--filled' : ''}${i === pin.length ? ' pin__box--current' : ''}`}>
                {i < pin.length ? '•' : ''}
              </span>
            ))}
          </span>
          <input
            ref={inputRef}
            className="pin__input"
            value={pin}
            onChange={(e) => type(e.target.value)}
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete="off"
            autoFocus
            disabled={busy || locked}
            aria-label="PIN 6자리"
            aria-invalid={!!error}
          />
        </label>
        {locked ? (
          <>
            <p className="pin__error" role="alert">
              PIN을 5번 틀려서 잠겼어요
            </p>
            <p className="pin__hint">{mmss(lockedUntil - now)} 뒤에 다시 입력할 수 있어요</p>
          </>
        ) : fails > 0 ? (
          <Fails remaining={remaining} fails={fails} error={error} />
        ) : error ? (
          <p className="pin__error" role="alert">
            {error}
          </p>
        ) : (
          <p className="pin__hint">{busy ? '확인하고 있어요' : '칸을 누르면 숫자 키보드가 나와요'}</p>
        )}

        <button type="button" className="link-btn pin__help" style={{ width: '100%' }} onClick={() => setHelp(true)}>
          PIN을 잊었어요
        </button>
      </div>

      {/* 식당 이름을 받은 뒤에 띄운다: 그때 홈 화면 아이콘·이름이 그 식당 것으로 바뀐다 */}
      {a2hs && name && (
        <A2hsSheet
          title="PIN을 넣기 전에 홈 화면에 추가해주세요"
          desc="홈 화면에 생긴 아이콘으로 열어서 PIN을 넣으면, 다음부터는 PIN 없이 바로 열려요"
          steps={[...a2hsSteps(), '홈 화면 아이콘으로 열고 PIN 넣기']}
          later={{
            label: '다음에',
            onClick: () => {
              markA2hsLater();
              setA2hs(false);
            },
          }}
          primary={{
            label: '알겠어요',
            onClick: () => {
              markA2hsDone();
              setA2hs(false);
            },
          }}
        />
      )}
      {help && (
        <Sheet onClose={() => setHelp(false)}>
          <h2 className="sheet__title">PIN을 잊으셨나요?</h2>
          <p className="sheet__desc sheet__desc--lg">JBOB 팀에 연락하면 새 PIN을 보내드려요</p>
          {/* ponytail: 팀 연락처가 정해지면 '팀에 문의하기' 버튼을 옆에 붙인다 */}
          <div className="actions">
            <button type="button" className="btn btn--outline" onClick={() => setHelp(false)}>
              닫기
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

/**
 * 틀린 횟수: 몇 번 더 틀리면 잠기는지 (서버가 알려줄 때) 또는 여기서 몇 번 틀렸는지.
 * 서버는 식당 단위로 세서 다른 기기에서 틀린 것도 들어가므로, 모를 때는 '남았다'고 단정하지 않는다
 */
function Fails({ remaining, fails, error }: { remaining: number | null; fails: number; error: string }) {
  return (
    <div className="pin__fails">
      {error && (
        <p className="pin__error" role="alert">
          {error}
        </p>
      )}
      <p className="pin__hint">
        {remaining != null ? `${remaining}번 더 틀리면 5분 동안 잠겨요` : `${fails}번 틀렸어요. ${MAX_FAILS}번 틀리면 5분 동안 잠겨요`}
      </p>
    </div>
  );
}
