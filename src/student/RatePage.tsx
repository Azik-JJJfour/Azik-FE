import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { dateLabel, kstDate } from '../api/time';
import { mealWord, mealName, type MealType, type MenuItem } from '../api/types';
import { Icon } from '../components/icons';
import { lang, t, tr } from '../lib/i18n';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar, useSnackbar } from '../components/ui';
import { markRated, menusOf, sentRating, STUDENT_TABS, TODAY, useMenus, type Rating } from './data';

type Vote = NonNullable<Rating['vote']>;

const REASONS = ['짰어요', '양이 적어요', '식었어요', '기타'];
const empty: Rating = { reasons: [], etc: '' };

/** "아쉬워요, 짰어요, 기타: 너무 매워요" */
function verdict(r: Rating): string {
  if (r.vote === 'good') return '좋아요';
  const reasons = r.reasons.map((x) => (x === '기타' && r.etc.trim() ? `기타: ${r.etc.trim()}` : x));
  return ['아쉬워요', ...reasons].join(', ');
}

/** 보낸 뒤 화면에 보여줄 평가 (고른 언어로). 식당에 보내는 글은 늘 한국어(verdict) */
function shownVerdict(r: Rating): string {
  if (r.vote === 'good') return t('좋아요');
  const reasons = r.reasons.map((x) => (x === '기타' && r.etc.trim() ? t('기타: {text}', { text: r.etc.trim() }) : t(x)));
  return [t('아쉬워요'), ...reasons].join(', ');
}

/**
 * 평가를 의견 글 하나로 만든다. 백엔드에 평가 전용 API가 없어서 POST /api/feedbacks 로 보낸다
 * (식당 학생 의견 화면에 이 글이 그대로 보인다)
 */
function toContent(meal: MealType, mealTypes: MealType[] | undefined, items: MenuItem[], ratings: Record<number, Rating>, wish: string, comment: string): string {
  const lines = items.filter((i) => ratings[i.id]?.vote).map((i) => `${i.name}: ${verdict(ratings[i.id])}`);
  const head = `[${mealName(meal, mealTypes)} 메뉴 평가]`;
  // 하고 싶은 말은 예전 글과 같이 '한 줄 의견'으로 보낸다 (식당 보고서가 이미 그 이름으로 읽는다)
  const extra = [...(wish.trim() ? [`먹고 싶은 메뉴: ${wish.trim()}`] : []), ...(comment.trim() ? [`한 줄 의견: ${comment.trim()}`] : [])];
  return [head, ...lines, ...extra].join('\n').slice(0, 1000);
}

/** S3 메뉴 평가 → S3-1 평가 보냄 */
export default function RatePage() {
  const id = Number(useParams().id);
  const [params] = useSearchParams();
  const meal = (params.get('meal') ?? 'lunch') as MealType;
  const data = useMenus(TODAY);
  const c = data?.cafeterias.find((x) => x.id === id);
  const items = menusOf(data?.days, id)?.meals.find((m) => m.meal_type === meal)?.items ?? [];
  // 오늘 이미 보낸 평가가 있으면 그 내용으로 채워 고치게 한다
  const [prev] = useState(() => sentRating(id, meal));
  const [ratings, setRatings] = useState<Record<number, Rating>>(prev?.ratings ?? {});
  const [wish, setWish] = useState(prev?.wish ?? '');
  const [comment, setComment] = useState(prev?.comment ?? '');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const snack = useSnackbar(104);
  // 홈 배너의 식당 고르기에서 왔으면 거기로 돌아간다
  const back = params.get('back') === 'pick' ? '/rate' : `/cafeterias/${id}?meal=${meal}`;

  // 교수회관처럼 고정 메뉴 중 하나를 골라 먹는 식당은 한 메뉴만 평가한다
  const single = !!c?.menu_fixed;
  const patch = (itemId: number, p: Partial<Rating>) =>
    setRatings((r) => ({ ...r, [itemId]: { ...empty, ...r[itemId], ...p } }));
  const vote = (itemId: number, v: Vote) => {
    const next = ratings[itemId]?.vote === v ? undefined : v;
    // 한 메뉴만: 다른 메뉴를 누르면 앞에 누른 메뉴의 평가(이유까지)는 지운다
    if (single) setRatings((r) => ({ [itemId]: { ...empty, ...r[itemId], vote: next } }));
    else patch(itemId, { vote: next });
  };
  const toggleReason = (itemId: number, reason: string) => {
    const cur = ratings[itemId]?.reasons ?? [];
    patch(itemId, { reasons: cur.includes(reason) ? cur.filter((x) => x !== reason) : [...cur, reason] });
  };

  const rated = items.filter((i) => ratings[i.id]?.vote);
  const canSend = rated.length > 0 || wish.trim().length > 0 || comment.trim().length > 0;

  async function send() {
    setSending(true);
    try {
      const res = await api.postFeedback({
        kind: 'cafeteria',
        cafeteria_id: id,
        meal_type: meal,
        content: toContent(meal, c?.meal_types, items, ratings, wish, comment),
        // 고친 평가면 앞 평가를 대신한다 (서버는 열쇠가 맞을 때만 앞 평가를 내린다)
        ...(prev?.edit_key && { replaces: { id: prev.id, edit_key: prev.edit_key } }),
      });
      markRated(id, meal, { id: res.id, edit_key: res.edit_key, ratings, wish, comment });
      setSent(true);
    } catch (e) {
      snack.show(e instanceof Error && lang() === 'ko' ? e.message : t('보내지 못했어요. 잠시 뒤 다시 해 주세요.'));
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="screen">
        <TopBar title={t('메뉴 평가')} closeTo={back} />
        <div className="done">
          <Icon name="checkCircle" />
          <p className="done__title">{t('평가를 보냈어요')}</p>
          <p className="done__sub">{t('식당에 그대로 전달할게요')}</p>
          {rated.length > 0 && (
            <div className="summary">
              {rated.map((i) => (
                <div key={i.id} className={`summary__row${ratings[i.id].vote === 'bad' ? ' summary__row--bad' : ''}`}>
                  <span>{tr(i.name, i.name_tr)}</span>
                  <span>{shownVerdict(ratings[i.id])}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bottom-cta">
          <Link to="/" className="btn btn--primary">
            {t('홈으로')}
          </Link>
        </div>
        <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} wideOnly />
      </div>
    );
  }

  return (
    <div className="screen">
      <TopBar title={t('메뉴 평가')} closeTo={back} />
      <div className="screen__body">
        <div className="rate-intro">
          <p>{t('{cafe}, {date} {meal}', { cafe: c ? tr(c.name, c.name_tr) : '', date: dateLabel(kstDate()), meal: mealWord(meal, c?.meal_types) })}</p>
          <h2>{t('오늘 {meal} 어땠나요?', { meal: mealWord(meal, c?.meal_types) })}</h2>
          {single && <p className="rate-intro__hint">{t('드신 메뉴 하나만 평가해 주세요')}</p>}
        </div>

        {items.map((i) => {
          const r = ratings[i.id];
          return (
            <div key={i.id} className="rate-item">
              <div className="rate-item__row">
                <span className="rate-item__name">
                  {breakAfterAmp(tr(i.name, i.name_tr))}
                  {i.sold_out && <small>{t('지금은 품절이에요')}</small>}
                </span>
                <button type="button" className="rate-btn" aria-pressed={r?.vote === 'good'} onClick={() => vote(i.id, 'good')}>
                  <Icon name="thumbsUp" />
                  {t('좋아요')}
                </button>
                <button type="button" className="rate-btn" aria-pressed={r?.vote === 'bad'} onClick={() => vote(i.id, 'bad')}>
                  <Icon name="thumbsDown" />
                  {t('아쉬워요')}
                </button>
              </div>
              {r?.vote === 'bad' && (
                <div className="reasons">
                  <p className="section-label">{t('어떤 점이 아쉬웠나요? (선택)')}</p>
                  <div className="chips">
                    {REASONS.map((x) => (
                      <button
                        key={x}
                        type="button"
                        className="chip chip--sm"
                        aria-pressed={r.reasons.includes(x)}
                        onClick={() => toggleReason(i.id, x)}
                      >
                        {t(x)}
                      </button>
                    ))}
                  </div>
                  {r.reasons.includes('기타') && (
                    <input
                      className="input"
                      style={{ height: 48 }}
                      placeholder={t('아쉬운 점을 적어주세요')}
                      maxLength={100}
                      value={r.etc}
                      onChange={(e) => patch(i.id, { etc: e.target.value })}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}

        <label style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 24 }}>
          <span className="section-label">{t('먹고 싶은 메뉴 (선택)')}</span>
          <input
            className="input"
            maxLength={50}
            placeholder={t('예: 마라탕, 돈가스')}
            value={wish}
            onChange={(e) => setWish(e.target.value)}
          />
          <span className="field-hint">{t('여러 개면 쉼표로 나눠 주세요. 식당이 식단을 짤 때 참고해요')}</span>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 24 }}>
          <span className="section-label">{t('하고 싶은 말 (선택)')}</span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={300}
            placeholder={t('식당에 전하고 싶은 말을 남겨주세요')}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </label>
      </div>
      <div className="bottom-cta">
        <button type="button" className="btn btn--primary" disabled={!canSend || sending} onClick={send}>
          {t(sending ? '보내는 중' : '평가 보내기')}
        </button>
      </div>
      {snack.node}
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} wideOnly />
    </div>
  );
}

/** '그린샐러드&드레싱'처럼 긴 이름이 단어 중간이 아니라 & 뒤에서 줄을 바꾸게 한다 */
function breakAfterAmp(name: string) {
  return name.split('&').flatMap((part, i) => (i ? ['&', <wbr key={i} />, part] : [part]));
}
