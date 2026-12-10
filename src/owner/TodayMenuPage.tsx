import { useRef, useState } from 'react';
import { api } from '../api/client';
import { dateLabel, hhmmOf, kstDate, kstISO } from '../api/time';
import { MEAL_LABEL, type CafeteriaMenus, type MealType } from '../api/types';
import { Icon } from '../components/icons';
import { Dialog, Segmented, Sheet, TopBar, useSnackbar } from '../components/ui';
import { useMealParam, useOwner } from './context';
import { OwnerFoot } from './OwnerLayout';

type Drafts = Record<string, string[]>;

// 고정 메뉴(1호관 상시 메뉴)는 서버가 날마다 붙이므로 뺀다. 같이 저장하면 올릴 때마다 늘어난다
const namesOf = (c: CafeteriaMenus): Drafts =>
  Object.fromEntries(c.meals.map((m) => [m.meal_type, m.items.filter((i) => !i.fixed).map((i) => i.name)]));

/** "군만두, 계란국" 처럼 쉼표나 줄바꿈으로 여러 개 */
const splitNames = (text: string) =>
  text
    .split(/[,\n]/)
    .map((t) => t.trim())
    .filter(Boolean);

/** R2 오늘 메뉴: 배식 사진과 오늘 메뉴를 학생 화면에 올린다 (1호관·6호관) */
export default function TodayMenuPage() {
  const { cafeteria, today, date } = useOwner();
  if (cafeteria.menu_fixed) {
    return (
      <div className="screen">
        <TopBar title="오늘 메뉴" meta={cafeteria.name} />
        <div className="screen__body">
          <div className="empty">
            <p className="empty__title">{cafeteria.name}은 메뉴가 정해져 있어요</p>
            <p>메뉴와 사진을 따로 올리지 않아도 돼요.</p>
          </div>
        </div>
        <OwnerFoot />
      </div>
    );
  }
  // 처음 불러온 오늘 메뉴로 편집을 시작하고, 날짜가 바뀌면 새로 시작한다
  return today ? <MenuEditor key={date} initial={today} /> : <div className="screen" />;
}

function MenuEditor({ initial }: { initial: CafeteriaMenus }) {
  const { cafeteria, today, reload, failMessage } = useOwner();
  const [meal, setMeal] = useMealParam(cafeteria);
  const [drafts, setDrafts] = useState<Drafts>(() => namesOf(initial));
  const [saved, setSaved] = useState<Drafts>(() => namesOf(initial));
  const [photos, setPhotos] = useState<Record<string, { url: string; at: string | null } | null>>(() =>
    Object.fromEntries(initial.meals.map((m) => [m.meal_type, m.photo_url ? { url: m.photo_url, at: m.photo_uploaded_at } : null])),
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const snack = useSnackbar(168);

  const names = drafts[meal] ?? [];
  const fixedNames = today?.meals.find((m) => m.meal_type === meal)?.items.filter((i) => i.fixed).map((i) => i.name) ?? [];
  const photo = photos[meal];
  const dirty = JSON.stringify(drafts) !== JSON.stringify(saved);
  const hasSoldOut = !!today?.meals.some((m) => m.items.some((i) => i.sold_out && !i.fixed));

  const setNames = (m: MealType, next: string[]) => setDrafts((d) => ({ ...d, [m]: next }));

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await api.uploadPhoto(meal, file);
      setPhotos((p) => ({ ...p, [res.meal_type]: { url: res.photo_url, at: kstISO() } }));
      snack.show('배식 사진을 올렸어요');
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function publish() {
    setConfirm(false);
    setSaving(true);
    const date = kstDate();
    // PUT /api/owner/menus 는 그 날짜 메뉴를 통째로 바꾸므로 모든 끼니를 같이 보낸다
    const items = cafeteria.meal_types.flatMap((m) => (drafts[m] ?? []).map((name) => ({ date, meal_type: m, name })));
    try {
      await api.saveMenus(items, [date]);
      setSaved(drafts);
      await reload();
      snack.show('학생 화면에 올렸어요', { label: '보기', run: () => window.open(`/cafeterias/${cafeteria.id}?meal=${meal}`, '_blank') });
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="screen">
      <TopBar title="오늘 메뉴" meta={`${cafeteria.name}, ${dateLabel(kstDate())}`} />
      <div className="screen__body">
        {cafeteria.meal_types.length > 1 && (
          <Segmented
            label="끼니"
            value={meal}
            onChange={setMeal}
            options={cafeteria.meal_types.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
          />
        )}

        <p className="section-label" style={{ paddingTop: 20 }}>
          배식 사진 1장
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png"
          capture="environment"
          hidden
          onChange={(e) => onPhoto(e.target.files?.[0])}
        />
        <div style={{ paddingTop: 8 }}>
          {photo ? (
            <div className="photo photo-preview">
              <img src={photo.url} alt={`${MEAL_LABEL[meal]} 배식 사진`} />
              {photo.at && <span className="photo__badge">{hhmmOf(photo.at)} 올림</span>}
              <button type="button" className="photo-preview__retake" onClick={() => fileRef.current?.click()} disabled={uploading}>
                <Icon name="camera" />
                {uploading ? '올리는 중' : '다시 찍기'}
              </button>
            </div>
          ) : (
            <button type="button" className="photo-drop" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Icon name="camera" />
              <span>{uploading ? '사진을 올리는 중이에요' : '사진 찍기 또는 앨범에서 고르기'}</span>
            </button>
          )}
        </div>

        <p className="section-label" style={{ paddingTop: 24 }}>
          메뉴 확인
        </p>
        {names.map((name, i) => (
          <div key={`${i}-${name}`} className="edit-row">
            <span>{name}</span>
            <button type="button" aria-label={`${name} 고치기`} onClick={() => setEditing(i)}>
              <Icon name="edit" />
            </button>
          </div>
        ))}
        <button type="button" className="add-row" onClick={() => setAdding(true)}>
          <Icon name="plus" />
          메뉴 추가
        </button>
        {fixedNames.length > 0 && (
          <>
            <p className="section-label" style={{ paddingTop: 24 }}>
              매일 나오는 메뉴
            </p>
            <p className="sub" style={{ paddingTop: 8 }}>
              {fixedNames.join(', ')}
            </p>
          </>
        )}
      </div>

      <OwnerFoot>
        {dirty ? (
          <button
            type="button"
            className="btn btn--primary"
            disabled={saving}
            onClick={() => (hasSoldOut ? setConfirm(true) : publish())}
          >
            {saving ? '올리는 중' : '이대로 올리기'}
          </button>
        ) : (
          <button type="button" className="btn btn--outline" disabled>
            {Object.values(saved).some((n) => n.length) ? '수정해서 다시 올리기' : '메뉴를 추가해 주세요'}
          </button>
        )}
      </OwnerFoot>
      {snack.node}

      {editing != null && names[editing] != null && (
        <EditSheet
          name={names[editing]}
          onClose={() => setEditing(null)}
          onSave={(v) => {
            setNames(meal, names.map((n, i) => (i === editing ? v : n)));
            setEditing(null);
          }}
          onRemove={() => {
            setNames(meal, names.filter((_, i) => i !== editing));
            setEditing(null);
          }}
        />
      )}
      {adding && (
        <AddSheet
          onClose={() => setAdding(false)}
          onAdd={(list) => {
            setNames(meal, [...names, ...list]);
            setAdding(false);
          }}
        />
      )}
      {confirm && (
        <Dialog onClose={() => setConfirm(false)}>
          <h2 className="dialog__title">다시 올리면 오늘 품절 표시가 모두 풀려요</h2>
          <p className="dialog__desc">품절 화면에서 다시 눌러야 해요. 올릴까요?</p>
          <div className="actions">
            <button type="button" className="btn btn--outline" onClick={() => setConfirm(false)}>
              취소
            </button>
            <button type="button" className="btn btn--primary" onClick={publish}>
              올리기
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/** R2-1 메뉴 고치기 */
function EditSheet(props: { name: string; onClose: () => void; onSave: (v: string) => void; onRemove: () => void }) {
  const [value, setValue] = useState(props.name);
  return (
    <Sheet onClose={props.onClose}>
      <h2 className="sheet__title">메뉴 고치기</h2>
      <label>
        <span className="field-label" style={{ marginTop: 0 }}>
          메뉴 이름
        </span>
        <input className="input" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
      </label>
      <button type="button" className="text-danger" onClick={props.onRemove}>
        이 메뉴 빼기
      </button>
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
function AddSheet(props: { onClose: () => void; onAdd: (names: string[]) => void }) {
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
