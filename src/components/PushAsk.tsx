import { useEffect, useState } from 'react';
import A2hsSheet from '../owner/A2hsSheet';
import { markPushAsked, pushGranted } from '../lib/push';
import { Sheet } from './ui';

type Step = 'ask' | 'done' | null;

/**
 * 처음 열 때 알림 켜기 (#285). 알림은 다 켜 둔 상태가 기본이라, 처음 한 번 '알림 켜기'를 묻고 끄는 곳을 알려 준다.
 * 이미 알림을 허용한 기기는 묻지 않고 바로 켠 뒤 켰다고만 알린다.
 * 켜거나 '다음에'를 누르면 다시 묻지 않는다. 켜다가 실패하면(네트워크 등) 다음에 열 때 다시 묻는다
 */
export function PushAsk(props: {
  who: 'student' | 'owner';
  /** 물을지 (shouldAskPush 결과와 화면 사정. 다른 안내 시트가 떠 있으면 false) */
  ready: boolean;
  enable: () => Promise<void>;
  text: { title: string; desc: string; later: string; on: string; doneTitle: string; doneDesc: string; ok: string; denied: string; failed: string };
  onClose?: () => void;
}) {
  const { who, ready, enable, text } = props;
  const [step, setStep] = useState<Step>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function turnOn() {
    setBusy(true);
    setError('');
    try {
      await enable();
      markPushAsked(who);
      setStep('done');
    } catch (e) {
      if (e instanceof Error && e.message === '알림을 허용해야 받을 수 있어요') {
        // 권한을 거절했으면 다시 묻지 않는다 (브라우저도 다시 묻지 않는다)
        markPushAsked(who);
        setError(text.denied);
      } else {
        setError(text.failed);
      }
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!ready || step) return;
    if (pushGranted()) {
      // 이미 허용한 기기: 묻지 않고 켠다 (실패하면 조용히 넘어가 다음에 다시)
      enable()
        .then(() => {
          markPushAsked(who);
          setStep('done');
        })
        .catch(() => props.onClose?.());
      return;
    }
    // oxlint-disable-next-line react/set-state-in-effect -- 처음 한 번 띄우는 안내
    setStep('ask');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 준비되면 한 번만
  }, [ready]);

  const close = () => {
    setStep(null);
    props.onClose?.();
  };

  if (step === 'ask')
    return (
      <A2hsSheet
        title={text.title}
        desc={
          <>
            {text.desc}
            {error && (
              <span className="text-danger" role="alert" style={{ display: 'block', marginTop: 8 }}>
                {error}
              </span>
            )}
          </>
        }
        later={{
          label: text.later,
          onClick: () => {
            if (busy) return;
            markPushAsked(who);
            close();
          },
        }}
        primary={{ label: busy ? '…' : text.on, onClick: () => !busy && turnOn() }}
      />
    );
  if (step === 'done')
    return (
      <Sheet onClose={close}>
        <div>
          <h2 className="sheet__title">{text.doneTitle}</h2>
          <p className="sheet__desc">{text.doneDesc}</p>
        </div>
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={close}>
            {text.ok}
          </button>
        </div>
      </Sheet>
    );
  return null;
}
