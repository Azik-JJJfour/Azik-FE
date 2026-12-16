import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { hhmmOf, kstHHMM } from '../api/time';
import { mealName } from '../api/types';
import { Segmented, useSnackbar } from '../components/ui';
import { useMealParam, useOwner } from './context';
import { OwnerTopBar } from './MoreSheet';
import { OwnerFoot } from './OwnerLayout';

const MAX_LEN = 100; // api-spec: 공지는 1~100자

/**
 * R4 긴급 공지: 고른 끼니 전체에 알릴 글을 올린다 ("30분 일찍 마감합니다").
 * 메뉴 하나의 품절·대체 메뉴는 품절 화면에서 적는다.
 */
export default function NoticePage() {
  const { cafeteria, today, reload, failMessage } = useOwner();
  const [meal, setMeal] = useMealParam(cafeteria);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const snack = useSnackbar(168);
    // 품절 화면의 '긴급 공지' 버튼으로 왔으면 왼쪽 위에 품절로 돌아가는 화살표를 둔다
  const fromSoldOut = useSearchParams()[0].get('from') === 'soldout';

  const posted = today?.meals.find((m) => m.meal_type === meal)?.notices ?? [];
  const content = text.trim();
  const manyMeals = cafeteria.meal_types.length > 1;

  // 메뉴가 없던 끼니는 오늘 데이터에 아직 없어서, 화면에서 고쳐 넣지 않고 서버에서 다시 불러온다
  async function send(work: Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await work;
      await reload();
      snack.show(done);
      return true;
    } catch (e) {
      snack.show(failMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function post() {
    if (content && (await send(api.postNotice(meal, content), '학생 화면에 공지를 올렸어요'))) setText('');
  }

  return (
    <div className="screen">
      <OwnerTopBar
        title="긴급 공지"
        meta={`${cafeteria.name} ${mealName(meal, cafeteria.meal_types)}`}
        backTo={fromSoldOut ? `/owner/soldout?meal=${meal}` : undefined}
      />
      <div className="screen__body">
        {manyMeals && (
          <Segmented
            label="끼니"
            value={meal}
            onChange={setMeal}
            options={cafeteria.meal_types.map((m) => ({ value: m, label: mealName(m, cafeteria.meal_types) }))}
          />
        )}

        <label>
          <span className="label-row" style={manyMeals ? undefined : { paddingTop: 0 }}>
            <span className="section-label">{mealName(meal, cafeteria.meal_types)} 전체에 알릴 내용</span>
            <span className="counter">
              {text.length}/{MAX_LEN}
            </span>
          </span>
          <textarea
            className="textarea"
            rows={3}
            value={text}
            maxLength={MAX_LEN}
            placeholder="예: 30분 일찍 마감합니다"
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <p className="muted" style={{ paddingTop: 8, fontSize: 12 }}>
          메뉴 하나가 품절이면 품절 탭에서 바로 대체 메뉴를 적어요
        </p>

        {content && (
          <>
            <p className="section-label" style={{ paddingTop: 28 }}>
              학생 화면에는 이렇게 보여요
            </p>
            <p className="notice" style={{ marginTop: 8 }}>
              <b>{kstHHMM()}</b>
              {content}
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
                  <b>{hhmmOf(n.at)}</b>
                  {n.content}
                </span>
                <button type="button" className="btn-sm" disabled={busy} onClick={() => send(api.deleteNotice(n.id), '공지를 내렸어요')}>
                  내리기
                </button>
              </div>
            ))}
            <p className="muted" style={{ paddingTop: 8, fontSize: 12 }}>
              오늘만 보이고, 내일이면 저절로 내려가요
            </p>
          </div>
        )}
      </div>

      <OwnerFoot>
        <button type="button" className="btn btn--primary" disabled={!content || busy} onClick={post}>
          {busy ? '올리는 중' : '공지 올리기'}
        </button>
      </OwnerFoot>
      {snack.node}
    </div>
  );
}
