import type { ReactNode } from 'react';
import { Sheet } from '../components/ui';

/**
 * 홈 화면에 추가하는 방법 안내 시트. 식당 화면을 열 때(OwnerLayout)와 아이폰의 로그인 링크 화면(OwnerLogin)에서 쓴다.
 * 순서(steps)가 있으면 번호를 붙여 보여준다
 */
export default function A2hsSheet(props: {
  title: string;
  desc: ReactNode;
  steps?: string[];
  later: { label: string; onClick: () => void };
  primary: { label: string; onClick: () => void };
}) {
  return (
    <Sheet onClose={props.later.onClick}>
      <div>
        <h2 className="sheet__title">{props.title}</h2>
        <p className="sheet__desc">{props.desc}</p>
      </div>
      {props.steps && (
        <ol className="steps">
          {props.steps.map((text, i) => (
            <li key={text} className="step">
              <span className="step__num">{i + 1}</span>
              {text}
            </li>
          ))}
        </ol>
      )}
      <div className="actions">
        <button type="button" className="btn btn--outline" onClick={props.later.onClick}>
          {props.later.label}
        </button>
        <button type="button" className="btn btn--primary" onClick={props.primary.onClick}>
          {props.primary.label}
        </button>
      </div>
    </Sheet>
  );
}
