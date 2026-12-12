import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { addDays, dateLabel, isoWeekday, kstDate } from '../api/time';
import { MEAL_LABEL, type Meal, type MealType } from '../api/types';
import { Icon } from '../components/icons';
import { Dialog, Segmented, TopBar, useSnackbar } from '../components/ui';
import { useOwner } from './context';
import { AddSheet, EditSheet } from './MenuSheets';

type ByMeal<T> = Partial<Record<MealType, T>>;
interface MealDraft {
  names: string[];
  note: string; // 안내 문구 "50개 한정", "미운영". 없으면 ''
}
type Menus = Record<string, ByMeal<MealDraft>>; // 날짜 → 끼니 → 메뉴와 안내

/** 그 날짜에 메뉴나 안내가 하나라도 있는지 */
const isFilled = (day: ByMeal<MealDraft> | undefined) => Object.values(day ?? {}).some((m) => m.names.length || m.note);

const DOW = ['월', '화', '수', '목', '금', '토', '일'];
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

/** R2-4 주간 식단표: 식단표 사진을 올리면 이번 주·다음 주 메뉴가 채워지고, 고쳐서 학생 화면에 올린다 */
export default function WeekMenuPage() {
  const { cafeteria } = useOwner();
  return cafeteria.menu_fixed ? <Navigate to="/owner/menu" replace /> : <WeekEditor />;
}

function WeekEditor() {
  const { cafeteria, today: todayMenus, reload, failMessage } = useOwner();
  const navigate = useNavigate();
  const today = kstDate();
  // 이번 주 월요일부터 14일 (GET /api/menus 가 한 번에 주는 최대 기간)
  const [days] = useState(() => {
    const monday = addDays(today, 1 - isoWeekday(today));
    return Array.from({ length: 14 }, (_, i) => addDays(monday, i));
  });
  const [picked, setPicked] = useState(today);
  const [saved, setSaved] = useState<Menus | null>(null); // 서버에 있는 메뉴
  const [drafts, setDrafts] = useState<Menus>({});
  const [fixed, setFixed] = useState<Record<string, ByMeal<string[]>>>({}); // 매일 나오는 메뉴 (1호관)
  const [loadError, setLoadError] = useState('');
  const [photo, setPhoto] = useState('');
  const [zoom, setZoom] = useState(false);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<{ meal: MealType; index: number } | null>(null);
  const [noting, setNoting] = useState<MealType | null>(null);
  const [adding, setAdding] = useState<MealType | null>(null);
  const [confirm, setConfirm] = useState<{ leaveTo: string } | 'soldOut' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const snack = useSnackbar(104);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const res = await api.getMenus({ from: days[0], to: days[13], cafeteria_id: cafeteria.id });
      const build = <T,>(of: (meal: Meal | undefined) => T): Record<string, ByMeal<T>> =>
        Object.fromEntries(
          days.map((d) => {
            const meals = res.days.find((x) => x.date === d)?.cafeterias[0]?.meals;
            return [d, Object.fromEntries(cafeteria.meal_types.map((m) => [m, of(meals?.find((x) => x.meal_type === m))]))];
          }),
        );
      const names = (meal: Meal | undefined, isFixed: boolean) =>
        meal?.items.filter((i) => i.fixed === isFixed).map((i) => i.name) ?? [];
      const menus: Menus = build((meal) => ({ names: names(meal, false), note: meal?.note ?? '' }));
      setSaved(menus);
      setDrafts(menus);
      // 이번 주 남은 날에 메뉴가 없고 다음 주만 등록돼 있으면 다음 주를 먼저 보여준다
      const first = days.find((d) => d >= today && isFilled(menus[d]));
      if (first && first >= days[7]) setPicked(first);
      setFixed(build((meal) => names(meal, true)));
    } catch (e) {
      setLoadError(failMessage(e));
    }
  }, [days, today, cafeteria.id, cafeteria.meal_types, failMessage]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- 서버에서 불러와 맞추는 effect라 괜찮다
    load();
  }, [load]);

  // 사진 미리보기 주소는 다 쓰면 지운다
  useEffect(() => () => URL.revokeObjectURL(photo), [photo]);

  const dirty = saved ? days.filter((d) => d >= today && JSON.stringify(drafts[d]) !== JSON.stringify(saved[d])) : [];
  const hasDirty = dirty.length > 0;

  // 올리지 않고 창을 닫으려 하면 브라우저가 한 번 물어본다
  useEffect(() => {
    if (!hasDirty && !reading) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [hasDirty, reading]);

  /** 올리지 않은 메뉴가 있을 때 화면 안의 링크(뒤로)를 누르면 먼저 물어본다 */
  function guardLeave(e: MouseEvent) {
    const link = (e.target as Element).closest('a');
    if (!link || (!hasDirty && !reading)) return;
    e.preventDefault();
    e.stopPropagation();
    setConfirm({ leaveTo: link.pathname });
  }

  const patch = (meal: MealType, change: Partial<MealDraft>) =>
    setDrafts((all) => ({ ...all, [picked]: { ...all[picked], [meal]: { names: [], note: '', ...all[picked]?.[meal], ...change } } }));

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      snack.show('사진은 10MB까지 올릴 수 있어요');
      return;
    }
    setReading(true);
    try {
      const { items, notes } = await api.parseMenus({ image: file });
      const found = [...items, ...notes];
      if (!found.length) {
        snack.show('메뉴를 찾지 못했어요. 글자가 잘 보이는 사진으로 다시 올려 주세요');
        return;
      }
      const dates = [...new Set(found.map((i) => i.date))].filter((d) => d >= today && days.includes(d)).sort();
      if (!dates.length) {
        snack.show(`오늘부터 ${dateLabel(days[13])}까지의 식단표만 등록할 수 있어요`);
        return;
      }
      // 식단표에 나온 날짜·끼니만 바꾼다. 중식만 있는 식단표로 석식이 지워지지 않게
      const meals = cafeteria.meal_types.filter((m) => found.some((i) => i.meal_type === m));
      const read = (d: string, m: MealType): MealDraft => ({
        names: items.filter((i) => i.date === d && i.meal_type === m && !fixed[d]?.[m]?.includes(i.name)).map((i) => i.name),
        note: notes.find((n) => n.date === d && n.meal_type === m)?.note ?? '',
      });
      setDrafts((all) => ({
        ...all,
        ...Object.fromEntries(
          dates.map((d) => [d, { ...all[d], ...Object.fromEntries(meals.map((m) => [m, read(d, m)])) }]),
        ),
      }));
      setPhoto(URL.createObjectURL(file));
      setPicked(dates[0]);
      snack.show(`${dates.length}일치 메뉴를 읽었어요. 확인하고 올려 주세요`);
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  // 메뉴를 다시 올리면 그 날짜의 품절 표시가 풀린다 (고정 메뉴의 품절은 그대로)
  const clearsSoldOut =
    dirty.includes(today) && !!todayMenus?.meals.some((m) => m.items.some((i) => i.sold_out && !i.fixed));

  async function publish() {
    setConfirm(null);
    setSaving(true);
    const all = dirty.flatMap((date) => cafeteria.meal_types.map((meal_type) => ({ date, meal_type, ...drafts[date][meal_type] })));
    const items = all.flatMap(({ date, meal_type, names = [] }) => names.map((name) => ({ date, meal_type, name })));
    const notes = all.flatMap(({ date, meal_type, note }) => (note ? [{ date, meal_type, note }] : []));
    try {
      await api.saveMenus(items, dirty, notes);
      setSaved(drafts);
      await reload();
      snack.show(`${dirty.length}일치 메뉴를 학생 화면에 올렸어요`);
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setSaving(false);
    }
  }

  const week = days.indexOf(picked) < 7 ? 'this' : 'next';
  const shown = week === 'this' ? days.slice(0, 7) : days.slice(7);
  const past = picked < today;
  const registered = (d: string) => isFilled(saved?.[d]);
  const count = (list: string[]) => {
    const n = list.filter(registered).length;
    return n ? `, ${n}일 등록됨` : '';
  };
  const menus = drafts[picked] ?? {};
  const editingName = editing && menus[editing.meal]?.names[editing.index];

  return (
    <div className="screen" onClickCapture={guardLeave}>
      <TopBar title="주간 식단표" meta={cafeteria.name} backTo="/owner/menu" />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
      <div className="screen__body">
        {loadError ? (
          <div className="empty">
            <p className="empty__title">메뉴를 불러오지 못했어요</p>
            <p>{loadError}</p>
            <button type="button" className="link-btn" style={{ width: '100%' }} onClick={load}>
              다시 불러오기
            </button>
          </div>
        ) : !saved ? null : reading ? (
          <div className="empty" role="status">
            <p className="empty__title">식단표를 읽고 있어요</p>
            <p>30초쯤 걸려요. 이 화면을 켜 두세요.</p>
          </div>
        ) : (
          <>
            {photo ? (
              <button type="button" className="photo sheet-photo" aria-label="식단표 사진 크게 보기" onClick={() => setZoom(true)}>
                <img src={photo} alt="" />
                <span className="sheet-photo__zoom">크게 보기</span>
              </button>
            ) : (
              <button type="button" className="photo-drop" style={{ height: 120 }} onClick={() => fileRef.current?.click()}>
                <Icon name="camera" />
                <span>식단표 사진 올리기</span>
              </button>
            )}
            {photo && (
              <button type="button" className="link-btn" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>
                다른 사진으로 다시 읽기
              </button>
            )}

            <div style={{ paddingTop: 16 }}>
              <Segmented
                label="주"
                value={week}
                onChange={(w) => setPicked(w === 'next' ? days[7] : today)}
                options={[
                  { value: 'this', label: `이번 주${count(days.slice(0, 7))}` },
                  { value: 'next', label: `다음 주${count(days.slice(7))}` },
                ]}
              />
            </div>
            <div className="week" role="group" aria-label="날짜">
              {shown.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  className={`week__day${d === today ? ' week__day--today' : ''}${dirty.includes(d) ? ' week__day--dirty' : registered(d) ? ' week__day--filled' : ''}`}
                  aria-pressed={d === picked}
                  aria-label={`${dateLabel(d)}${dirty.includes(d) ? ' 아직 안 올림' : registered(d) ? ' 등록됨' : ''}`}
                  onClick={() => setPicked(d)}
                >
                  {DOW[i]}
                  <span className="week__date">{Number(d.slice(8))}</span>
                  <span className="dot" />
                </button>
              ))}
            </div>
            <p className="week-legend">
              <span className="week-legend__item week__day--filled"><span className="dot" /> 등록됨</span>
              {hasDirty && <span className="week-legend__item week__day--dirty"><span className="dot" /> 아직 안 올림</span>}
            </p>
            <p className="sub" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {past ? '지난 메뉴는 고칠 수 없어요' : '메뉴를 누르면 고치거나 뺄 수 있어요'}
            </p>

            {cafeteria.meal_types.map((meal) => (
              <div key={meal} className="week-meal">
                <div className="week-meal__head">{MEAL_LABEL[meal]}</div>
                {menus[meal]?.note && (
                  <button type="button" className="notice notice--edit" disabled={past} onClick={() => setNoting(meal)}>
                    {menus[meal].note}
                  </button>
                )}
                <div className="item-chips">
                  {menus[meal]?.names.map((name, index) => (
                    <button
                      key={`${index}-${name}`}
                      type="button"
                      className="edit-chip"
                      disabled={past}
                      onClick={() => setEditing({ meal, index })}
                    >
                      {name}
                    </button>
                  ))}
                  {!past && (
                    <button type="button" className="edit-chip edit-chip--add" aria-label={`${MEAL_LABEL[meal]} 메뉴 추가`} onClick={() => setAdding(meal)}>
                      <Icon name="plus" />
                      추가
                    </button>
                  )}
                  {!past && !menus[meal]?.note && (
                    <button type="button" className="edit-chip edit-chip--add" aria-label={`${MEAL_LABEL[meal]} 안내 추가`} onClick={() => setNoting(meal)}>
                      <Icon name="plus" />
                      안내
                    </button>
                  )}
                </div>
                {!!fixed[picked]?.[meal]?.length && <p className="sub">매일 나오는 메뉴: {fixed[picked][meal].join(', ')}</p>}
              </div>
            ))}
          </>
        )}
      </div>

      <div className="bottom-cta">
        <button
          type="button"
          className="btn btn--primary"
          disabled={!hasDirty || saving || reading}
          onClick={() => (clearsSoldOut ? setConfirm('soldOut') : publish())}
        >
          {saving ? '올리는 중' : hasDirty ? `${dirty.length}일치 메뉴 올리기` : '바뀐 메뉴가 없어요'}
        </button>
      </div>
      {snack.node}

      {editing && editingName != null && (
        <EditSheet
          name={editingName}
          onClose={() => setEditing(null)}
          onSave={(v) => {
            patch(editing.meal, { names: menus[editing.meal]!.names.map((n, i) => (i === editing.index ? v : n)) });
            setEditing(null);
          }}
          onRemove={() => {
            patch(editing.meal, { names: menus[editing.meal]!.names.filter((_, i) => i !== editing.index) });
            setEditing(null);
          }}
        />
      )}
      {noting && (
        <EditSheet
          kind="안내"
          name={menus[noting]?.note ?? ''}
          onClose={() => setNoting(null)}
          onSave={(v) => {
            patch(noting, { note: v });
            setNoting(null);
          }}
          onRemove={() => {
            patch(noting, { note: '' });
            setNoting(null);
          }}
        />
      )}
      {adding && (
        <AddSheet
          onClose={() => setAdding(null)}
          onAdd={(list) => {
            patch(adding, { names: [...(menus[adding]?.names ?? []), ...list] });
            setAdding(null);
          }}
        />
      )}
      {zoom && (
        <div className="zoom" role="dialog" aria-modal="true" aria-label="식단표 사진">
          <img src={photo} alt="올린 식단표" />
          <button type="button" className="zoom__close" onClick={() => setZoom(false)}>
            닫기
          </button>
        </div>
      )}
      {confirm && (
        <Dialog onClose={() => setConfirm(null)}>
          <h2 className="dialog__title">
            {confirm === 'soldOut' ? '다시 올리면 오늘 품절 표시가 모두 풀려요' : '아직 메뉴를 올리지 않았어요'}
          </h2>
          <p className="dialog__desc">
            {confirm === 'soldOut' ? '품절 화면에서 다시 눌러야 해요. 올릴까요?' : '지금 나가면 읽은 메뉴와 고친 내용이 사라져요.'}
          </p>
          <div className="actions">
            <button type="button" className="btn btn--outline" onClick={() => setConfirm(null)}>
              취소
            </button>
            <button
              type="button"
              className={`btn ${confirm === 'soldOut' ? 'btn--primary' : 'btn--danger'}`}
              onClick={() => (confirm === 'soldOut' ? publish() : navigate(confirm.leaveTo))}
            >
              {confirm === 'soldOut' ? '올리기' : '나가기'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
