import { dateLabel, hhmmOf, kstDate, kstHHMM } from '../api/time';
import { mealName, type MealType } from '../api/types';
import { MIN_FOR_RATIO, num, reasonsText, topReason, type ItemScore, type Quote, type Report } from './feedbackReport';

const DASH = '—';
/** 문서는 요약이라 긴 글은 줄인다 (전체는 앱에서). 메뉴 표의 '기타' 글은 많은 순으로 몇 개만 */
const DOC_SAID = 3;
const SAID_CHARS = 60;
const QUOTE_CHARS = 200;

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}… (전체 ${num(text.length)}자)` : text);

/** 끼니에서 가장 많이 나온 아쉬운 이유 "짰어요 3" */
function mealTopReason(items: ItemScore[]): string {
  const sum: Record<string, number> = {};
  for (const i of items) for (const [r, n] of Object.entries(i.reasons)) sum[r] = (sum[r] ?? 0) + n;
  const top = Object.entries(sum).sort((a, b) => b[1] - a[1])[0];
  return top ? `${top[0]} ${num(top[1])}` : DASH;
}

/**
 * 'PDF로 저장' 때만 보이는 문서판 보고서. 화면판은 훑어보기용이고, 이쪽은 남겨 두고 공유하는 문서라
 * 머리(식당·날짜·출력 시각) → 결론 → 끼니별 요약표 → 메뉴별 표 → 학생이 쓴 글 순서로, 흑백으로 뽑아도 읽히게 표와 숫자로만 쓴다.
 * 화면에서는 숨긴다 (styles.css @media print)
 */
/** period: 보고서 기간 (생략하면 오늘). '최근 7일'로 고르면 "12월 12일 (토) ~ 12월 18일 (금)" */
export default function ReportDoc({ cafeteria, mealTypes, report, period }: { cafeteria: string; mealTypes: MealType[]; report: Report; period?: string }) {
  const today = kstDate();
  const meals = report.meals.map((m) => ({ ...m, items: [...m.issues, ...m.liked] }));
  let no = 0;
  return (
    <article className="report-doc" aria-hidden="true">
      <header className="doc-head">
        <p className="doc-head__brand">JBOB</p>
        <h1>학생 의견 보고서</h1>
        <table className="doc-meta">
          <tbody>
            <tr>
              <th>식당</th>
              <td>{cafeteria}</td>
              <th>날짜</th>
              <td>{period ?? dateLabel(today)}</td>
            </tr>
            <tr>
              <th>대상</th>
              <td>{meals.length ? meals.map((m) => (m.meal ? mealName(m.meal, mealTypes) : '기타')).join(', ') : DASH}</td>
              <th>출력</th>
              <td>
                {today.replaceAll('-', '.')} {kstHHMM()}
              </td>
            </tr>
          </tbody>
        </table>
      </header>

      <section>
        <h2>{++no}. 요약</h2>
        <p className="doc-lead">{report.headline}.</p>
        {meals.length > 0 && (
          <table className="doc-table">
            <thead>
              <tr>
                <th className="meal">끼니</th>
                <th className="num">평가 인원</th>
                <th className="num">좋아요</th>
                <th className="num">아쉬워요</th>
                <th>가장 많은 아쉬움</th>
              </tr>
            </thead>
            <tbody>
              {meals.map((m) => (
                <tr key={m.meal ?? '-'}>
                  <td className="meal">{m.meal ? mealName(m.meal, mealTypes) : '기타'}</td>
                  <td className="num">{num(m.raters)}명</td>
                  <td className="num">{num(m.items.reduce((n, i) => n + i.good, 0))}</td>
                  <td className="num">{num(m.items.reduce((n, i) => n + i.bad, 0))}</td>
                  <td>{mealTopReason(m.items)}</td>
                </tr>
              ))}
              <tr className="doc-total">
                <td className="meal">합계</td>
                <td className="num">{num(report.raters)}명</td>
                <td className="num">{num(report.good)}</td>
                <td className="num">{num(report.bad)}</td>
                <td>{report.reasons[0] ? `${report.reasons[0][0]} ${num(report.reasons[0][1])}` : DASH}</td>
              </tr>
            </tbody>
          </table>
        )}
        {report.worst && (
          <p className="doc-note">
            확인이 필요한 메뉴: {report.worst.name} (아쉬워요 {num(report.worst.bad)}
            {topReason(report.worst) && `, 주요 이유 ${topReason(report.worst)![0]} ${num(topReason(report.worst)![1])}`})
          </p>
        )}
      </section>

      {meals.length > 0 && (
        <section>
          <h2>{++no}. 메뉴별 평가</h2>
          {meals.map((m) => (
            <div key={m.meal ?? '-'} className="doc-meal">
              <h3>
                {m.meal ? mealName(m.meal, mealTypes) : '메뉴 평가'} <span>평가 {num(m.raters)}명, 아쉬움이 있는 메뉴부터</span>
              </h3>
              <table className="doc-table">
                <thead>
                  <tr>
                    <th className="name">메뉴</th>
                    <th className="num">좋아요</th>
                    <th className="num">아쉬워요</th>
                    <th className="num ratio">
                      좋아요
                      <br />
                      비율
                    </th>
                    <th>아쉬운 이유</th>
                  </tr>
                </thead>
                <tbody>
                  {m.items.map((i) => {
                    const n = i.good + i.bad;
                    const said = i.etc.slice(0, DOC_SAID).map((t) => `“${cut(t.text, SAID_CHARS)}”${t.count > 1 ? ` ×${num(t.count)}` : ''}`);
                    if (i.etc.length > DOC_SAID) said.push(`외 기타 의견 ${num(i.etc.length - DOC_SAID)}개`);
                    const reasons = reasonsText(i, ', ');
                    return (
                      <tr key={i.name}>
                        <td className="name">{i.name}</td>
                        <td className="num">{num(i.good)}</td>
                        <td className="num">{num(i.bad)}</td>
                        <td className="num">{n >= MIN_FOR_RATIO ? `${Math.round((i.good / n) * 100)}%` : DASH}</td>
                        <td>
                          {reasons || DASH}
                          {said.map((t) => (
                            <span key={t} className="doc-said">
                              {t}
                            </span>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </section>
      )}

      {report.wishes.length > 0 && (
        <section>
          <h2>
            {++no}. 학생들이 먹고 싶은 메뉴 <span>많이 나온 순</span>
          </h2>
          <table className="doc-table">
            <thead>
              <tr>
                <th className="name">메뉴</th>
                <th className="num">학생 수</th>
              </tr>
            </thead>
            <tbody>
              {report.wishes.map((w) => (
                <tr key={w.text}>
                  <td className="name">{cut(w.text, SAID_CHARS)}</td>
                  <td className="num">{num(w.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      {report.comments.length > 0 && <QuoteTable no={++no} title="학생 한마디" list={report.comments} mealTypes={mealTypes} />}
      {report.others.length > 0 && <QuoteTable no={++no} title="그 밖의 의견" list={report.others} mealTypes={mealTypes} />}

      <footer className="doc-foot">
        <p>운영팀이 확인해 식당에 전달한 의견만 모았습니다.</p>
        <p>
          좋아요 비율은 평가가 {MIN_FOR_RATIO}명 이상인 메뉴만 적었습니다. 평가 인원이 적은 날의 숫자는 참고용입니다. ({DASH}: 해당 없음)
        </p>
        <p>
          같은 글은 하나로 묶었고, 긴 글은 {QUOTE_CHARS}자까지, 메뉴별 기타 의견은 많은 순으로 {DOC_SAID}개까지 적었습니다. 전체 글은 JBOB 식당 화면에서 볼 수 있습니다.
        </p>
      </footer>
    </article>
  );
}

function QuoteTable({ no, title, list, mealTypes }: { no: number; title: string; list: Quote[]; mealTypes: MealType[] }) {
  return (
    <section>
      <h2>
        {no}. {title} <span>{num(list.reduce((n, q) => n + q.count, 0))}개</span>
      </h2>
      <table className="doc-table">
        <thead>
          <tr>
            <th className="time">시각</th>
            <th className="meal">끼니</th>
            <th>내용</th>
          </tr>
        </thead>
        <tbody>
          {list.map((q, i) => (
            <tr key={i}>
              <td className="time">
                {q.at.slice(0, 10) === kstDate() ? hhmmOf(q.at) : `${Number(q.at.slice(5, 7))}/${Number(q.at.slice(8, 10))} ${hhmmOf(q.at)}`}
              </td>
              <td className="meal">{q.meal ? mealName(q.meal, mealTypes) : DASH}</td>
              <td>
                {cut(q.text, QUOTE_CHARS)}
                {q.count > 1 && <b> (같은 의견 {num(q.count)}개)</b>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
