import { useState } from 'react';
import { Icon } from '../components/icons';
import { Sheet } from '../components/ui';

/** "군만두, 계란국" 처럼 쉼표나 줄바꿈으로 여러 개 */
const splitNames = (text: string) =>
  text
    .split(/[,\n]/)
    .map((t) => t.trim())
    .filter(Boolean);

/** R2-1 메뉴 고치기 */
export function EditSheet(props: { name: string; kind?: '메뉴' | '안내'; onClose: () => void; onSave: (v: string) => void; onRemove: () => void }) {
  const [value, setValue] = useState(props.name);
  const note = props.kind === '안내';
  return (
    <Sheet onClose={props.onClose}>
      <h2 className="sheet__title">{note ? '안내 문구' : '메뉴 고치기'}</h2>
      <label>
        <span className="field-label" style={{ marginTop: 0 }}>
          {note ? '학생 화면에 보일 안내' : '메뉴 이름'}
        </span>
        <input className="input" placeholder={note ? '50개 한정, 미운영' : undefined} maxLength={note ? 200 : 100} value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      </label>
      {props.name && (
        <button type="button" className="text-danger" onClick={props.onRemove}>
          이 {props.kind ?? '메뉴'} 빼기
        </button>
      )}
      <div className="actions">
        <button type="button" className="btn btn--outline" onClick={props.onClose}>
          취소
        </button>
        <button type="button" className="btn btn--primary" disabled={!value.trim()} onClick={() => props.onSave(value.trim())}>
          저장
        </button>
      </div>
    </Sheet>
  );
}

/** R2-3 메뉴 한 번에 입력: 쉼표나 엔터로 여러 개 */
export function AddSheet(props: { onClose: () => void; onAdd: (names: string[]) => void }) {
  const [chips, setChips] = useState<string[]>([]);
  const [text, setText] = useState('');
  const all = [...chips, ...splitNames(text)];

  function onChange(v: string) {
    // 쉼표를 치는 순간 앞부분을 칩으로 만든다
    if (/[,\n]/.test(v)) {
      const parts = v.split(/[,\n]/);
      setChips((c) => [...c, ...parts.slice(0, -1).map((t) => t.trim()).filter(Boolean)]);
      setText(parts.at(-1) ?? '');
    } else setText(v);
  }

  return (
    <Sheet onClose={props.onClose}>
      <h2 className="sheet__title">메뉴 추가</h2>
      <label>
        <span className="field-label" style={{ marginTop: 0 }}>
          메뉴 이름 <span className="muted" style={{ fontWeight: 400 }}>쉼표나 엔터로 여러 개</span>
        </span>
        <input
          className="input"
          value={text}
          placeholder="군만두, 계란국"
          autoFocus
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.preventDefault();
              onChange(`${text},`);
            }
          }}
        />
      </label>
      {chips.length > 0 && (
        <div className="tag-chips">
          {chips.map((c, i) => (
            <span key={`${i}-${c}`} className="tag-chip">
              {c}
              <button type="button" aria-label={`${c} 지우기`} onClick={() => setChips(chips.filter((_, j) => j !== i))}>
                <Icon name="remove" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="actions">
        <button type="button" className="btn btn--outline" onClick={props.onClose}>
          취소
        </button>
        <button type="button" className="btn btn--primary" disabled={!all.length} onClick={() => props.onAdd(all)}>
          {all.length ? `${all.length}개 추가` : '추가'}
        </button>
      </div>
    </Sheet>
  );
}
