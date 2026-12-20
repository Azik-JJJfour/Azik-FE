import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { addDays, dateLabel, isoWeekday, kstDate } from '../api/time';
import { mealName, type Meal, type MealType } from '../api/types';
import { DayStrip } from '../components/DayStrip';
import { Icon } from '../components/icons';
import { Jebap } from '../components/Jebap';
import { Dialog, TabBar, TopBar, useSnackbar } from '../components/ui';
import { lostSoldOuts, ownerTabs, useOwner } from './context';
import { AddSheet, EditSheet } from './MenuSheets';

type ByMeal<T> = Partial<Record<MealType, T>>;
interface MealDraft {
  names: string[];
  note: string; // 안내 문구 "50개 한정", "미운영". 없으면 ''
}
type Menus = Record<string, ByMeal<MealDraft>>; // 날짜 → 끼니 → 메뉴와 안내

/** 그 날짜에 메뉴나 안내가 하나라도 있는지 */
const isFilled = (day: ByMeal<MealDraft> | undefined) => Object.values(day ?? {}).some((m) => m.names.length || m.note);

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_PHOTOS = 10; // 1호관은 끼니마다 한 장이라 여러 장을 한 번에 읽는다

/** R2-4 주간 식단표: 식단표 사진을 올리면 이번 주·다음 주 메뉴가 채워지고, 고쳐서 학생 화면에 올린다 */
/** 메뉴판을 읽는 동안 문구를 3초마다 바꿔서 멈춘 게 아니라 진행 중이라는 걸 보여 준다 */
const READING_LINES = ['잠시만 기다려 주세요', '메뉴판을 열심히 읽고 있어요', '날짜와 끼니를 나누고 있어요'];

/** 메뉴판 읽는 중: 요리사 제밥이 몸통이 돌고(채팅 화면과 같은 움직임), 아래 문구가 바뀐다 */
function Reading() {
  const [line, setLine] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setLine((n) => (n + 1) % READING_LINES.length), 3000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="empty reading" role="status">
      <Jebap chef className="jebap--color jebap--alive reading__jebap" />
      <p key={line} className="empty__title reading__line">
        {READING_LINES[line]}
      </p>
      <p>30초쯤 걸려요. 이 화면을 켜 두세요.</p>
    </div>
  );
}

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
  // 매일 나오는 일반 메뉴 (1호관). 화면에는 안 보이고, 식단표 사진을 읽을 때 정식으로 잘못 들어가지 않게 거르는 데만 쓴다
  const [fixed, setFixed] = useState<Record<string, ByMeal<string[]>>>({});
  const [drafts, setDrafts] = useState<Menus>({});
  const [loadError, setLoadError] = useState('');
  const [photos, setPhotos] = useState<string[]>([]); // 읽은 메뉴판 사진 미리보기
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
      setFixed(build((meal) => names(meal, true)));
      // 이번 주 남은 날에 메뉴가 없고 다음 주만 등록돼 있으면 다음 주를 먼저 보여준다
      const first = days.find((d) => d >= today && isFilled(menus[d]));
      if (first && first >= days[7]) setPicked(first);
    } catch (e) {
      setLoadError(failMessage(e));
    }
  }, [days, today, cafeteria.id, cafeteria.meal_types, failMessage]);

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- 서버에서 불러와 맞추는 effect라 괜찮다
    load();
  }, [load]);

  // 사진 미리보기 주소는 다 쓰면 지운다
  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p)), [photos]);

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

  async function onPhotos(files: File[]) {
    if (!files.length) return;
    if (files.length > MAX_PHOTOS) {
      snack.show(`사진은 한 번에 ${MAX_PHOTOS}장까지 올릴 수 있어요`);
      return;
    }
    if (files.some((f) => f.size > MAX_PHOTO_BYTES)) {
      snack.show('사진은 한 장에 10MB까지 올릴 수 있어요');
      return;
    }
    setReading(true);
    try {
      const { items, notes } = await api.parseMenus({ images: files });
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
      setPhotos(files.map((f) => URL.createObjectURL(f)));
      setPicked(dates[0]);
      snack.show(`${dates.length}일치 메뉴를 읽었어요. 확인하고 올려 주세요`);
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  // 오늘 메뉴에서 빼거나 이름을 고친 품절 메뉴. 다시 올리면 이 메뉴들만 품절 표시가 풀린다
  const lost = dirty.includes(today) ? lostSoldOuts(todayMenus, (m) => drafts[today]?.[m]?.names ?? []) : [];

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
      <input ref={fileRef} type="file" accept="image/jpeg,image/png" multiple hidden onChange={(e) => onPhotos([...(e.target.files ?? [])])} />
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
          <Reading />
        ) : (
          <>
            {photos.length ? (
              <button type="button" className="photo sheet-photo" aria-label="메뉴판 사진 크게 보기" onClick={() => setZoom(true)}>
                <img src={photos[0]} alt="" decoding="async" />
                <span className="sheet-photo__zoom">{photos.length > 1 ? `${photos.length}장 크게 보기` : '크게 보기'}</span>
              </button>
            ) : (
              <button type="button" className="photo-drop" style={{ height: 120 }} onClick={() => fileRef.current?.click()}>
                <Icon name="camera" />
                <span>식단표나 메뉴판 사진 올리기</span>
                <span className="photo-drop__hint">끼니마다 찍은 사진은 여러 장을 한 번에 골라 주세요</span>
              </button>
            )}
            {!!photos.length && (
              <button type="button" className="link-btn" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>
                다른 사진으로 다시 읽기
              </button>
            )}

            <DayStrip
              days={days}
              today={today}
              picked={picked}
              onPick={setPicked}
              onWeek={(w) => setPicked(w === 1 ? days[7] : today)}
              weekNote={count}
              dot
              day={(d) => ({
                className: dirty.includes(d) ? 'week__day--dirty' : registered(d) ? 'week__day--filled' : undefined,
                label: `${dateLabel(d)}${dirty.includes(d) ? ' 아직 안 올림' : registered(d) ? ' 등록됨' : ''}`,
              })}
            />
            {/* 등록된 날은 점만으로 알 수 있어 범례 없이, 읽고 아직 안 올린 날(다른 색 점)만 알려 준다 */}
            {hasDirty && (
              <p className="week-legend">
                <span className="week-legend__item week__day--dirty"><span className="dot" /> 아직 안 올림</span>
              </p>
            )}
            <p className="sub" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {past ? '지난 메뉴는 고칠 수 없어요' : '메뉴를 누르면 고치거나 뺄 수 있어요'}
            </p>

            {cafeteria.meal_types.map((meal) => (
              <div key={meal} className="week-meal">
                <div className="week-meal__head">
                  {mealName(meal, cafeteria.meal_types)}
                  {/* '50개 한정', '미운영'처럼 끼니 전체에 붙는 안내라 메뉴 칩 옆이 아니라 끼니 이름 줄에 (있으면 아래 안내 상자를 눌러 고친다) */}
                  {!past && !menus[meal]?.note && (
                    <button type="button" className="week-meal__note-add" aria-label={`${mealName(meal, cafeteria.meal_types)} 안내 추가`} onClick={() => setNoting(meal)}>
                      <Icon name="megaphone" />
                      안내 추가
                    </button>
                  )}
                </div>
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
                    <button type="button" className="edit-chip edit-chip--add" aria-label={`${mealName(meal, cafeteria.meal_types)} 메뉴 추가`} onClick={() => setAdding(meal)}>
                      <Icon name="plus" />
                      메뉴 추가
                    </button>
                  )}
                </div>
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
          onClick={() => (lost.length ? setConfirm('soldOut') : publish())}
        >
          {saving ? '올리는 중' : hasDirty ? `${dirty.length}일치 메뉴 올리기` : '바뀐 메뉴가 없어요'}
        </button>
      </div>
      {/* 폰에서는 탭 없이 쓰는 하위 화면, 넓은 화면에서는 다른 식당 화면처럼 위쪽 메뉴를 두고 같은 폭으로 */}
      <TabBar tabs={ownerTabs(cafeteria)} wideOnly />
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
        <div className="zoom" role="dialog" aria-modal="true" aria-label="메뉴판 사진">
          {photos.map((p, i) => (
            <img key={p} src={p} alt={`올린 메뉴판 ${i + 1}`} />
          ))}
          <button type="button" className="zoom__close" onClick={() => setZoom(false)}>
            닫기
          </button>
        </div>
      )}
      {confirm && (
        <Dialog onClose={() => setConfirm(null)}>
          <h2 className="dialog__title">
            {confirm === 'soldOut' ? `${lost.join(', ')}의 품절 표시가 풀려요` : '아직 메뉴를 올리지 않았어요'}
          </h2>
          <p className="dialog__desc">
            {confirm === 'soldOut' ? '다른 메뉴의 품절은 그대로예요. 올릴까요?' : '지금 나가면 읽은 메뉴와 고친 내용이 사라져요.'}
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
