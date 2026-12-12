import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { ApiError } from '../api/types';
import { Sheet } from '../components/ui';
import { ownerHome } from './context';
import { saveSession } from './session';

const LEN = 6;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return 'PIN이 맞지 않아요. 다시 눌러주세요';
    if (e.status === 429) return '여러 번 틀려서 5분 동안 잠겼어요';
    if (e.status === 404) return '없는 식당 링크예요. 링크를 다시 확인해 주세요';
  }
  return '연결이 안 돼요. 잠시 뒤 다시 눌러주세요';
}

/** R1 식당 로그인: 식당 전용 링크(/owner/login/:slug) + PIN 6자리 */
export default function OwnerLogin() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [help, setHelp] = useState(false);
  const [name, setName] = useState<string | null>(null);

  // 링크만으로 어느 식당인지 보여준다 (GET /api/owner/cafeterias/{slug})
  useEffect(() => {
    api
      .getOwnerCafeteriaName(slug)
      .then((r) => setName(r.name))
      .catch((e) => setError(errorText(e)));
  }, [slug]);

  async function press(k: string) {
    if (busy || pin.length >= LEN) return;
    const next = pin + k;
    setError('');
    setPin(next);
    if (next.length < LEN) return;
    setBusy(true);
    try {
      const session = await api.login(slug, next);
      saveSession(session);
      navigate(ownerHome(session.cafeteria), { replace: true, state: { firstLogin: true } });
    } catch (e) {
      setError(errorText(e));
      setPin('');
    } finally {
      setBusy(false);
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

        <div className={`pin__boxes${error ? ' pin__boxes--error' : ''}`} aria-label={`${pin.length}자리 입력됨`}>
          {Array.from({ length: LEN }, (_, i) => (
            <span key={i} className={`pin__box${i < pin.length ? ' pin__box--filled' : ''}`}>
              {i < pin.length ? '•' : ''}
            </span>
          ))}
        </div>
        {error && (
          <p className="pin__error" role="alert">
            {error}
          </p>
        )}

        <div className="keypad">
          {KEYS.map((k) => (
            <button key={k} type="button" className="key" onClick={() => press(k)} disabled={busy}>
              {k}
            </button>
          ))}
          <span />
          <button type="button" className="key" onClick={() => press('0')} disabled={busy}>
            0
          </button>
          <button type="button" className="key key--text" onClick={() => setPin((p) => p.slice(0, -1))} disabled={busy}>
            지우기
          </button>
        </div>
        <button type="button" className="link-btn" style={{ width: '100%' }} onClick={() => setHelp(true)}>
          PIN을 잊었어요
        </button>
      </div>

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
