import { useState } from 'react';
import { api } from '../api/client';
import { noticesOf, noticeText } from '../api/status';
import { kstHHMM, kstISO } from '../api/time';
import { MEAL_LABEL } from '../api/types';
import { Segmented, TopBar, useSnackbar } from '../components/ui';
import { useMealParam, useOwner, withSoldOut } from './context';
import { OwnerFoot } from './OwnerLayout';

const MAX_SUB = 20;

/**
 * R4 긴급 공지. api-spec 에서 공지는 따로 저장하지 않고 품절 기록(대체 메뉴 포함)으로 만든다.
 * 그래서 '어떤 메뉴가 품절됐는지 + 대신 나오는 메뉴'를 고르면 학생 화면에 "12:32 탕수육 품절, 군만두로 대체해요"가 뜬다.
 */
export default function NoticePage() {
  const { cafeteria, today, setToday, failMessage } = useOwner();
  const [meal, setMeal] = useMealParam(cafeteria.meal_types);
  const [pick, setPick] = useState<number | null>(null);
  const [sub, setSub] = useState('');
  const [busy, setBusy] = useState(false);
  const snack = useSnackbar(168);

  const mealData = today?.meals.find((m) => m.meal_type === meal);
  const onSale = mealData?.items.filter((i) => !i.sold_out) ?? [];
  const picked = onSale.find((i) => i.id === pick);
  const posted = noticesOf(mealData);

  function changeMeal(m: typeof meal) {
    setMeal(m);
    setPick(null);
  }

  async function post() {
    if (!picked) return;
    setBusy(true);
    const substitute = sub.trim() || null;
    try {
      const res = await api.setSoldOut(picked.id, substitute);
      setToday((c) => c && withSoldOut(c, picked.id, { at: res.at ?? kstISO(), substitute }));
      setPick(null);
      setSub('');
      snack.show('학생 화면에 공지를 올렸어요');
    } catch (e) {
      snack.show(failMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function takeDown(id: number) {
    try {
      await api.clearSoldOut(id);
      setToday((c) => c && withSoldOut(c, id, null));
      snack.show('공지를 내리고 다시 판매중으로 바꿨어요');
    } catch (e) {
      snack.show(failMessage(e));
    }
  }

  return (
    <div className="screen">
      <TopBar title="긴급 공지" meta={`${cafeteria.name} ${MEAL_LABEL[meal]}`} />
      <div className="screen__body">
        {cafeteria.meal_types.length > 1 && (
          <div style={{ paddingBottom: 20 }}>
            <Segmented
              label="끼니"
              value={meal}
              onChange={changeMeal}
              options={cafeteria.meal_types.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
            />
          </div>
        )}

        <p className="section-label">어떤 메뉴가 품절됐나요</p>
        <div className="chips" style={{ paddingTop: 8 }}>
          {onSale.length === 0 && <p className="sub">{mealData ? '모든 메뉴가 이미 품절이에요' : '오늘 메뉴가 없어요'}</p>}
          {onSale.map((i) => (
            <button key={i.id} type="button" className="chip" aria-pressed={i.id === pick} onClick={() => setPick(i.id)}>
              {i.name}
            </button>
          ))}
        </div>

        <label>
          <span className="label-row">
            <span className="section-label">대신 나오는 메뉴 (선택)</span>
            <span className="counter">
              {sub.length}/{MAX_SUB}
            </span>
          </span>
          <input
            className="input"
            value={sub}
            maxLength={MAX_SUB}
            placeholder="예: 군만두"
            onChange={(e) => setSub(e.target.value)}
          />
        </label>

        {picked && (
          <>
            <p className="section-label" style={{ paddingTop: 28 }}>
              학생 화면에는 이렇게 보여요
            </p>
            <p className="notice" style={{ marginTop: 8 }}>
              <b>{kstHHMM()}</b>
              {noticeText(picked.name, sub.trim() || null)}
            </p>
          </>
        )}

        <div className="divider" />
        <p className="section-label" style={{ paddingTop: 16 }}>
          지금 올라가 있는 공지
        </p>
        {posted.length === 0 ? (
          <p className="sub" style={{ paddingTop: 8, fontSize: 14 }}>
            없음
          </p>
        ) : (
          <div className="notice-list">
            {posted.map((n) => (
              <div key={n.id} className="notice-list__row">
                <span>
                  <b>{n.time}</b>
                  {n.text}
                </span>
                <button type="button" className="btn-sm" onClick={() => takeDown(n.id)}>
                  내리기
                </button>
              </div>
            ))}
            <p className="muted" style={{ paddingTop: 8, fontSize: 12 }}>
              내리면 그 메뉴는 다시 판매중이 돼요
            </p>
          </div>
        )}
      </div>

      <OwnerFoot>
        <button type="button" className="btn btn--primary" disabled={!picked || busy} onClick={post}>
          {busy ? '올리는 중' : '공지 올리기'}
        </button>
      </OwnerFoot>
      {snack.node}
    </div>
  );
}
