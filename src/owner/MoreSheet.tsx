import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { ApiError, mealName, type MealHour, type MealType, type OwnerRequestKind } from '../api/types';
import { Icon } from '../components/icons';
import { Switch } from '../components/Switch';
import { ThemeToggle } from '../components/ThemeToggle';
import { Sheet, TopBar, useSnackbar } from '../components/ui';
import { ownerPushOn, pushAvailability, setOwnerPush } from '../lib/push';
import { useOwner } from './context';
import { newsFor } from './news';
import { NewsSheet } from './NewsSheet';

const DOW = ['', '월', '화', '수', '목', '금', '토', '일'];

/** [1,2,3,4,5] → "월~금", [6,7] → "토·일", 매일 → "매일" */
function daysText(days: number[]): string {
  const d = [...days].sort((a, b) => a - b);
  if (d.length === 7) return '매일';
  const run = d.every((x, i) => i === 0 || x === d[i - 1] + 1);
  return run && d.length > 2 ? `${DOW[d[0]]}~${DOW[d.at(-1)!]}` : d.map((x) => DOW[x]).join(', ');
}

const hourLine = (h: MealHour, mealTypes: MealType[]) =>
  `${mealName(h.meal_type, mealTypes)} ${daysText(h.weekdays)} ${h.open}~${h.close}${h.note ? ` (${h.note})` : ''}${h.price_label ? `, ${h.price_label}` : ''}`;

/**
 * 식당 탭 화면(품절, 오늘 메뉴, 공지, 학생 의견)의 상단 바. 어느 탭에서든 오른쪽 위 ••• 로 같은 식당 메뉴를 연다.
 * snackBottom: 아래에 버튼 줄이 있는 화면은 안내가 버튼을 가리지 않게 올린다
 */
export function OwnerTopBar({ title, meta, snackBottom, backTo }: { title: ReactNode; meta?: ReactNode; snackBottom?: number; backTo?: string }) {
  const [more, setMore] = useState(false);
  const snack = useSnackbar(snackBottom);
  return (
    <>
      <TopBar title={title} meta={meta} backTo={backTo} onMore={() => setMore(true)} />
      {more && (
        <MoreSheet
          onClose={() => setMore(false)}
          onDone={(text) => {
            setMore(false);
            snack.show(text);
          }}
        />
      )}
      {snack.node}
    </>
  );
}

/** R6 상단 '더보기'를 누르면 나오는 식당 메뉴 */
export default function MoreSheet({ onClose, onDone }: { onClose: () => void; onDone: (text: string) => void }) {
  const { cafeteria, logout } = useOwner();
  const navigate = useNavigate();
  const [hours, setHours] = useState(false);
  const [pin, setPin] = useState(false);
  const [news, setNews] = useState(false);
  const [ask, setAsk] = useState(false);

  if (ask) return <RequestSheet onClose={() => setAsk(false)} onDone={() => onDone('JBOB 팀에 보냈어요. 확인하고 연락드릴게요')} />;

  if (news) return <NewsSheet cafeteria={cafeteria.name} list={newsFor(cafeteria.name)} onClose={() => setNews(false)} />;
  if (pin) return <PinSheet onClose={() => setPin(false)} onDone={() => onDone('PIN을 바꿨어요')} />;

  return (
    <Sheet onClose={onClose}>
      <div>
        <h2 className="sheet-head__title">{cafeteria.name}</h2>
        <p className="sheet-head__sub">{cafeteria.location && cafeteria.location !== cafeteria.name ? cafeteria.location : 'JBOB 식당용'}</p>
      </div>
      <div className="menu-rows">
        <button type="button" className="menu-row" aria-expanded={hours} onClick={() => setHours((v) => !v)}>
          <span>운영 시간 보기</span>
          <Icon name="chevron" />
        </button>
        {hours && (
          <p className="menu-row__detail">
            {cafeteria.meal_hours?.length
              ? cafeteria.meal_hours.map((h) => (
                  <span key={`${h.meal_type}-${h.weekdays.join()}`} style={{ display: 'block' }}>
                    {hourLine(h, cafeteria.meal_types)}
                  </span>
                ))
              : `${cafeteria.close_time}에 운영을 마쳐요`}
          </p>
        )}
        <PushRow />
        <button type="button" className="menu-row" onClick={() => navigate('/owner/install')}>
          <span>홈 화면에 추가하는 방법</span>
          <Icon name="chevron" />
        </button>
        <button type="button" className="menu-row" onClick={() => setNews(true)}>
          <span>JBOB 소식</span>
          <Icon name="chevron" />
        </button>
        <button type="button" className="menu-row" onClick={() => setPin(true)}>
          <span>PIN 바꾸기</span>
          <Icon name="chevron" />
        </button>
        <button type="button" className="menu-row" onClick={() => setAsk(true)}>
          <span>JBOB 팀에 요청하기</span>
          <Icon name="chevron" />
        </button>
        {/* 학생 화면 푸터와 같은 라이트·다크 스위치 (식당 화면은 푸터가 없어서 여기에) */}
        <div className="menu-row">
          <span>화면 모드</span>
          <ThemeToggle />
        </div>
        <button type="button" className="menu-row menu-row--danger" onClick={logout}>
          <span>로그아웃</span>
        </button>
      </div>
    </Sheet>
  );
}

/**
 * 알림 받기 (#253): 이 기기에서 학생 의견·끼니 리포트·메뉴 미등록 알림을 켜고 끈다.
 * 아이폰은 홈 화면에 추가한 앱에서만 켤 수 있어 그 안내를 대신 보여 준다
 */
function PushRow() {
  const navigate = useNavigate();
  const [on, setOn] = useState(ownerPushOn);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const can = pushAvailability();
  if (can === 'off') return null;

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      await setOwnerPush(!on);
      setOn(!on);
    } catch (e) {
      setError(e instanceof Error && e.message === '알림을 허용해야 받을 수 있어요' ? e.message : '알림을 바꾸지 못했어요. 잠시 뒤 다시 해 주세요');
    } finally {
      setBusy(false);
    }
  }

  if (can === 'install')
    return (
      <button type="button" className="menu-row" onClick={() => navigate('/owner/install')}>
        <span>
          알림 받기
          <small>아이폰은 홈 화면에 추가한 앱에서 켤 수 있어요</small>
        </span>
        <Icon name="chevron" />
      </button>
    );
  return (
    <>
      <div className="menu-row">
        <span>
          알림 받기
          <small>{can === 'denied' ? '휴대폰 설정에서 JBOB 알림을 허용해 주세요' : '학생 의견, 끼니 리포트, 메뉴를 안 올렸을 때'}</small>
        </span>
        <Switch label="알림 받기" on={on} busy={busy || can === 'denied'} onChange={toggle} />
      </div>
      {error && (
        <p className="text-danger" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

function pinError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return '지금 PIN이 맞지 않아요';
    if (e.status === 429) return '여러 번 틀려서 5분 동안 잠겼어요';
    if (e.status === 422) return '새 PIN은 숫자 6자리로 정해 주세요';
  }
  return e instanceof Error ? e.message : '바꾸지 못했어요. 잠시 뒤 다시 해 주세요';
}

/** PIN 바꾸기 (PUT /api/owner/pin). 이미 로그인한 다른 기기는 그대로 로그인돼 있다 */
function PinSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const six = (v: string) => /^[0-9]{6}$/.test(v);
  const mismatch = again.length === 6 && next !== again;

  async function save() {
    setBusy(true);
    setError('');
    try {
      await api.changePin(current, next);
      onDone();
    } catch (e) {
      setError(pinError(e));
    } finally {
      setBusy(false);
    }
  }

  const field = (label: string, value: string, set: (v: string) => void) => (
    <label>
      <span className="field-label" style={{ marginTop: 0 }}>
        {label}
      </span>
      <input
        className="input"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={value}
        onChange={(e) => set(e.target.value.replace(/\D/g, ''))}
      />
    </label>
  );

  return (
    <Sheet onClose={onClose}>
      <h2 className="sheet__title">PIN 바꾸기</h2>
      {field('지금 PIN', current, setCurrent)}
      {field('새 PIN (숫자 6자리)', next, setNext)}
      {field('새 PIN 한 번 더', again, setAgain)}
      {(error || mismatch) && (
        <p className="text-danger" role="alert">
          {mismatch ? '새 PIN이 서로 달라요' : error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn btn--outline" onClick={onClose}>
          취소
        </button>
        <button
          type="button"
          className="btn btn--primary"
          disabled={busy || !six(current) || !six(next) || next !== again}
          onClick={save}
        >
          {busy ? '바꾸는 중' : '바꾸기'}
        </button>
      </div>
    </Sheet>
  );
}

const REQUEST_KINDS: { value: OwnerRequestKind; label: string; placeholder: string }[] = [
  { value: 'bug', label: '오류 신고', placeholder: '어떤 화면에서 무엇이 안 되는지 적어 주세요' },
  { value: 'feature', label: '이런 기능 필요해요', placeholder: '있으면 좋겠는 기능을 적어 주세요' },
  { value: 'etc', label: '기타', placeholder: 'JBOB 팀에 하고 싶은 말을 적어 주세요' },
];

/** JBOB 팀에 요청하기 (POST /api/owner/requests). 디스코드와 시트로 바로 간다 */
function RequestSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [kind, setKind] = useState<OwnerRequestKind>('bug');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const current = REQUEST_KINDS.find((k) => k.value === kind)!;

  async function send() {
    setBusy(true);
    setError('');
    try {
      await api.sendOwnerRequest(kind, text.trim());
      onDone();
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 429
          ? '오늘은 요청을 더 보낼 수 없어요. 내일 다시 보내 주세요'
          : '보내지 못했어요. 잠시 뒤 다시 해 주세요',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet onClose={onClose}>
      <h2 className="sheet__title">JBOB 팀에 요청하기</h2>
      <div className="chips">
        {REQUEST_KINDS.map((k) => (
          <button key={k.value} type="button" className="chip" aria-pressed={k.value === kind} onClick={() => setKind(k.value)}>
            {k.label}
          </button>
        ))}
      </div>
      <textarea
        className="textarea"
        style={{ height: 140, marginTop: 16 }}
        maxLength={1000}
        aria-label="요청 내용"
        placeholder={current.placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {error && (
        <p className="text-danger" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn btn--outline" onClick={onClose}>
          취소
        </button>
        <button type="button" className="btn btn--primary" disabled={busy || !text.trim()} onClick={send}>
          {busy ? '보내는 중' : '보내기'}
        </button>
      </div>
    </Sheet>
  );
}
