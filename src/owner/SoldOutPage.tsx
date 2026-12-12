import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { dateLabel, kstDate, kstISO } from '../api/time';
import { MEAL_LABEL, type MenuItem } from '../api/types';
import { Dialog, Segmented, TopBar, useSnackbar } from '../components/ui';
import { eulReul, shortName } from '../lib/josa';
import { byCorner, mealStatusText } from '../api/status';
import { lastChange, useMealParam, useOwner, withSoldOut } from './context';
import MoreSheet from './MoreSheet';
import { OwnerFoot } from './OwnerLayout';

const MAX_SUB = 20;

/** 품절 칸 바로 아래에서 대신 나오는 메뉴를 적는다. 비우고 저장하면 대체 메뉴가 지워진다 */
function SubstituteForm({ item, onSave }: { item: MenuItem; onSave: (substitute: string | null) => void }) {
  const saved = item.sold_out?.substitute ?? '';
  const [text, setText] = useState(saved);
  const value = text.trim();
  return (
    <form
      className="sub-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (value !== saved) onSave(value || null);
      }}
    >
      <span className="section-label" aria-hidden="true">
        대체 메뉴
      </span>
      <input
        className="input"
        aria-label={`${item.name} 대신 나오는 메뉴`}
        value={text}
        maxLength={MAX_SUB}
        placeholder="예: 군만두"
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" className="btn-sm" disabled={value === saved}>
        저장
      </button>
    </form>
  );
}

/** R3 품절: 끼니별 메뉴를 판매중/품절로 바꾸고, 품절이면 대체 메뉴를 적는다 */
export default function SoldOutPage() {
  const { cafeteria, today, setToday, reload, failMessage } = useOwner();
  const navigate = useNavigate();
  const [meal, setMeal] = useMealParam(cafeteria);
  const [more, setMore] = useState(false);
  const [confirmAll, setConfirmAll] = useState(false);
  const snack = useSnackbar();

  const items = today?.meals.find((m) => m.meal_type === meal)?.items ?? [];
  const status = mealStatusText(cafeteria, meal);
  const changed = lastChange(today);

  /** 화면을 먼저 바꾸고 서버에 보낸다. 실패하면 되돌린다 */
  async function apply(item: MenuItem, soldOut: boolean, substitute: string | null = null) {
    const next = soldOut ? { at: item.sold_out?.at ?? kstISO(), substitute } : null;
    setToday((c) => c && withSoldOut(c, item.id, next));
    try {
      if (soldOut) await api.setSoldOut(item.id, substitute);
      else await api.clearSoldOut(item.id);
      return true;
    } catch (e) {
      setToday((c) => c && withSoldOut(c, item.id, item.sold_out));
      snack.show(failMessage(e));
      return false;
    }
  }

  async function toggle(item: MenuItem) {
    const toSoldOut = !item.sold_out;
    const prevSub = item.sold_out?.substitute ?? null;
    if (!(await apply(item, toSoldOut))) return;
    const name = eulReul(shortName(item.name));
    snack.show(toSoldOut ? `${name} 품절로 바꿨어요` : `${name} 다시 판매중으로 바꿨어요`, {
      label: '되돌리기',
      run: () => apply({ ...item, sold_out: toSoldOut ? null : item.sold_out }, !toSoldOut, prevSub),
    });
  }

  async function saveSubstitute(item: MenuItem, substitute: string | null) {
    if (await apply(item, true, substitute)) snack.show(substitute ? '대체 메뉴를 학생 화면에 올렸어요' : '대체 메뉴를 지웠어요');
  }

  async function soldOutAll() {
    setConfirmAll(false);
    const targets = items.filter((i) => !i.sold_out);
    const at = kstISO();
    setToday((c) => c && targets.reduce((acc, i) => withSoldOut(acc, i.id, { at, substitute: null }), c));
    const results = await Promise.allSettled(targets.map((i) => api.setSoldOut(i.id)));
    const failed = results.find((r) => r.status === 'rejected');
    if (failed) {
      snack.show(failMessage((failed as PromiseRejectedResult).reason));
      reload();
    }
    else snack.show(`${MEAL_LABEL[meal]} 메뉴를 모두 품절로 바꿨어요`);
  }

  return (
    <div className="screen">
      <TopBar title={cafeteria.name} meta={dateLabel(kstDate())} onMore={() => setMore(true)} />
      <div className="screen__body">
        {cafeteria.meal_types.length > 1 && (
          <Segmented
            label="끼니"
            value={meal}
            onChange={setMeal}
            options={cafeteria.meal_types.map((m) => ({ value: m, label: MEAL_LABEL[m] }))}
          />
        )}
        <div className="meta-row" style={{ paddingTop: cafeteria.meal_types.length > 1 ? 16 : 0 }}>
          <span className={status.open ? 'meta-row__open' : 'meta-row__closed'}>{status.text}</span>
          {changed && <span className="meta-row__right">마지막 변경 {changed}</span>}
        </div>

        {today && items.length === 0 ? (
          <div className="empty">
            <p className="empty__title">오늘 {MEAL_LABEL[meal]} 메뉴가 없어요</p>
            {!cafeteria.menu_fixed && <p>오늘 메뉴 탭에서 먼저 올려주세요.</p>}
          </div>
        ) : (
          <div style={{ paddingTop: 4 }}>
            {byCorner(items).map((g) => (
              <div key={g.corner ?? '-'}>
                {g.corner && <p className="section-label corner-label">{g.corner}</p>}
                {g.items.map((item) => (
                  <Fragment key={item.id}>
                    <div className="row">
                      <span className={`row__name row__name--bold${item.sold_out ? ' is-soldout' : ''}`}>{item.name}</span>
                      <button type="button" className="toggle" aria-pressed={!!item.sold_out} onClick={() => toggle(item)}>
                        {item.sold_out ? '품절' : '판매중'}
                      </button>
                    </div>
                    {item.sold_out && <SubstituteForm item={item} onSave={(s) => saveSubstitute(item, s)} />}
                  </Fragment>
                ))}
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div className="btn-row">
            <button
              type="button"
              className="btn btn--outline"
              disabled={items.every((i) => i.sold_out)}
              onClick={() => setConfirmAll(true)}
            >
              {MEAL_LABEL[meal]} 전체 품절
            </button>
            <button type="button" className="btn btn--outline" onClick={() => navigate(`/owner/notice?meal=${meal}`)}>
              긴급 공지
            </button>
          </div>
        )}
      </div>
      <OwnerFoot />
      {snack.node}

      {confirmAll && (
        <Dialog onClose={() => setConfirmAll(false)}>
          <h2 className="dialog__title">{MEAL_LABEL[meal]} 메뉴를 모두 품절로 바꿀까요?</h2>
          <div className="actions">
            <button type="button" className="btn btn--outline" onClick={() => setConfirmAll(false)}>
              취소
            </button>
            <button type="button" className="btn btn--danger" onClick={soldOutAll}>
              모두 품절
            </button>
          </div>
        </Dialog>
      )}

      {more && (
        <MoreSheet
          onClose={() => setMore(false)}
          onDone={(text) => {
            setMore(false);
            snack.show(text);
          }}
        />
      )}

    </div>
  );
}
