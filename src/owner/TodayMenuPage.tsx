import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { dateLabel, hhmmOf, kstDate, kstISO } from '../api/time';
import { MEAL_LABEL, type CafeteriaMenus, type MealType, type Photo } from '../api/types';
import { Icon } from '../components/icons';
import { Dialog, Segmented, Sheet, TopBar, useSnackbar } from '../components/ui';
import { useMealParam, useOwner } from './context';
import { AddSheet, EditSheet } from './MenuSheets';
import { OwnerFoot } from './OwnerLayout';

type Drafts = Record<string, string[]>;

const MAX_PHOTOS = 5; // 백엔드와 같은 한도 (끼니마다)

/** 대표 사진이 맨 앞. 예전 서버처럼 photos 가 없으면 대표 사진 한 장으로 */
const photosOf = (c: CafeteriaMenus): Record<string, Photo[]> =>
  Object.fromEntries(
    c.meals.map((m) => [
      m.meal_type,
      m.photos ?? (m.photo_url ? [{ id: 0, url: m.photo_url, at: m.photo_uploaded_at ?? '' }] : []),
    ]),
  );

// 고정 메뉴(1호관 상시 메뉴)는 서버가 날마다 붙이므로 뺀다. 같이 저장하면 올릴 때마다 늘어난다
const namesOf = (c: CafeteriaMenus): Drafts =>
  Object.fromEntries(c.meals.map((m) => [m.meal_type, m.items.filter((i) => !i.fixed).map((i) => i.name)]));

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
  const [photos, setPhotos] = useState<Record<string, Photo[]>>(() => photosOf(initial));
  const [uploading, setUploading] = useState(false);
  const [viewing, setViewing] = useState<Photo | null>(null);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const snack = useSnackbar(168);

  const names = drafts[meal] ?? [];
  const fixedNames = today?.meals.find((m) => m.meal_type === meal)?.items.filter((i) => i.fixed).map((i) => i.name) ?? [];
  const mealPhotos = photos[meal] ?? [];
  const dirty = JSON.stringify(drafts) !== JSON.stringify(saved);
  const hasSoldOut = !!today?.meals.some((m) => m.items.some((i) => i.sold_out && !i.fixed));

  const setNames = (m: MealType, next: string[]) => setDrafts((d) => ({ ...d, [m]: next }));

  async function onPhotos(files: File[]) {
    if (!files.length) return;
    const room = MAX_PHOTOS - mealPhotos.length;
    setUploading(true);
    let added = 0;
    try {
      // 한 장씩 올려서 중간에 실패해도 앞의 사진은 남는다
      for (const file of files.slice(0, room)) {
        const res = await api.uploadPhoto(meal, file);
        const photo = { id: res.id, url: res.photo_url, at: kstISO() };
        setPhotos((p) => ({ ...p, [res.meal_type]: [...(p[res.meal_type] ?? []), photo] }));
        added++;
      }
      snack.show(files.length > room ? `${MAX_PHOTOS}장까지라 ${added}장만 올렸어요` : `배식 사진 ${added}장을 올렸어요`);
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function makeMain(photo: Photo) {
    setViewing(null);
    try {
      await api.setMainPhoto(photo.id);
      setPhotos((p) => ({ ...p, [meal]: [photo, ...mealPhotos.filter((x) => x.id !== photo.id)] }));
      snack.show('대표 사진을 바꿨어요');
    } catch (e) {
      snack.show(failMessage(e));
    }
  }

  async function remove(photo: Photo) {
    setViewing(null);
    try {
      await api.deletePhoto(photo.id);
      setPhotos((p) => ({ ...p, [meal]: mealPhotos.filter((x) => x.id !== photo.id) }));
      snack.show('사진을 지웠어요');
    } catch (e) {
      snack.show(failMessage(e));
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
        <Link to="/owner/menu/week" className="week-entry">
          <Icon name="tabWeek" />
          <span>주간 식단표 등록</span>
          <Icon name="chevron" />
        </Link>
        {cafeteria.meal_types.length > 1 && (
          <Segmented
            label="끼니"
            value={meal}
            onChange={setMeal}
            options={cafeteria.meal_types.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
          />
        )}

        <p className="section-label" style={{ paddingTop: 20 }}>
          배식 사진 (최대 {MAX_PHOTOS}장)
        </p>
        <p className="sub" style={{ paddingTop: 4, fontSize: 14 }}>
          첫 사진이 대표 사진으로 학생 화면 맨 앞에 보여요. 한 상 차림 사진을 추천해요.
        </p>
        {/* 카메라로 바로 찍거나 앨범에서 여러 장을 고를 수 있게 capture 는 붙이지 않는다 */}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png"
          multiple
          hidden
          onChange={(e) => onPhotos([...(e.target.files ?? [])])}
        />
        <div style={{ paddingTop: 8 }}>
          {mealPhotos.length ? (
            <div className="photo-grid">
              {mealPhotos.map((p, i) => (
                <button key={p.id} type="button" className="photo photo-grid__item" aria-label={`${i ? `사진 ${i + 1}` : '대표 사진'} 보기`} onClick={() => setViewing(p)}>
                  <img src={p.url} alt="" />
                  {i === 0 && <span className="photo__badge">대표</span>}
                </button>
              ))}
              {mealPhotos.length < MAX_PHOTOS && (
                <button type="button" className="photo-grid__add" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  <Icon name={uploading ? 'camera' : 'plus'} />
                  {uploading ? '올리는 중' : '사진 추가'}
                </button>
              )}
            </div>
          ) : (
            <button type="button" className="photo-drop" onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Icon name="camera" />
              <span>{uploading ? '사진을 올리는 중이에요' : '사진 찍기 또는 앨범에서 고르기'}</span>
              {!uploading && <span className="photo-drop__hint">여러 장을 한 번에 골라도 돼요</span>}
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
      {viewing && (
        <Sheet onClose={() => setViewing(null)}>
          <div className="photo photo-viewer">
            <img src={viewing.url} alt={`${MEAL_LABEL[meal]} 배식 사진`} />
            {viewing.at && <span className="photo__badge">{hhmmOf(viewing.at)} 올림</span>}
          </div>
          {viewing.id > 0 && (
            <button type="button" className="text-danger" onClick={() => remove(viewing)}>
              이 사진 지우기
            </button>
          )}
          <div className="actions">
            <button type="button" className="btn btn--outline" onClick={() => setViewing(null)}>
              닫기
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={viewing.id === mealPhotos[0]?.id || viewing.id <= 0}
              onClick={() => makeMain(viewing)}
            >
              {viewing.id === mealPhotos[0]?.id ? '지금 대표 사진' : '대표 사진으로'}
            </button>
          </div>
        </Sheet>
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
