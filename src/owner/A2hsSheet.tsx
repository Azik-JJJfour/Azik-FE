import { useState } from 'react';
import { Sheet } from '../components/ui';

const A2HS_KEY = 'jbob-owner-a2hs-done';

/** 기기마다 '홈 화면에 추가' 버튼 위치가 달라서 안내 순서도 다르게 */
function a2hsSteps(): [string, string] {
  const ua = navigator.userAgent;
  // iPadOS는 데스크톱 Safari처럼 'Macintosh'로 알려 오므로 터치 지원으로 가린다
  const iPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (iPad) return ['위쪽 공유 버튼 누르기', '홈 화면에 추가 누르기'];
  if (/iPhone|iPod/.test(ua)) return ['아래쪽 공유 버튼 누르기', '홈 화면에 추가 누르기'];
  if (/Android/.test(ua)) return ['오른쪽 위 메뉴(⋮) 누르기', "'홈 화면에 추가' 또는 '앱 설치' 누르기"];
  return ['브라우저 메뉴나 공유 버튼 누르기', '홈 화면에 추가 누르기'];
}

/** 첫 로그인 직후, 휴대폰에서 아직 홈 화면 앱으로 열지 않았으면 안내한다 (노트북·데스크톱에서는 띄우지 않음) */
function shouldAskA2hs(firstLogin: boolean): boolean {
  try {
    const isPhone = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    return firstLogin && isPhone && !localStorage.getItem(A2HS_KEY) && !window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

/** 홈 화면에 추가하는 방법 안내. 어느 화면으로 열리든 로그인 직후 한 번 뜬다. '알겠어요'를 누르면 이 기기에서는 다시 띄우지 않는다 */
export default function A2hsSheet({ firstLogin }: { firstLogin: boolean }) {
  const [open, setOpen] = useState(() => shouldAskA2hs(firstLogin));
  if (!open) return null;
  const onClose = () => setOpen(false);
  return (
    <Sheet onClose={onClose}>
      <div>
        <h2 className="sheet__title">홈 화면에 추가해두세요</h2>
        <p className="sheet__desc">다음부터 앱처럼 바로 열려요</p>
      </div>
      <ol className="steps">
        {a2hsSteps().map((text, i) => (
          <li key={text} className="step">
            <span className="step__num">{i + 1}</span>
            {text}
          </li>
        ))}
      </ol>
      <div className="actions">
        <button type="button" className="btn btn--outline" onClick={onClose}>
          다음에
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            try {
              localStorage.setItem(A2HS_KEY, '1');
            } catch {
              /* 저장 못 하면 다음 로그인 때 다시 안내 */
            }
            onClose();
          }}
        >
          알겠어요
        </button>
      </div>
    </Sheet>
  );
}
