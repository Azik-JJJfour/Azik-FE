import { Sheet } from '../components/ui';
import { A2HS_KEY, a2hsSteps } from './a2hs';

/**
 * 홈 화면에 추가하는 방법 안내. 어느 화면으로 열리든 로그인 직후 한 번 뜬다 (띄울지는 shouldAskA2hs).
 * '알겠어요'를 누르면 이 기기에서는 다시 띄우지 않는다
 */
export default function A2hsSheet({ onClose }: { onClose: () => void }) {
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
