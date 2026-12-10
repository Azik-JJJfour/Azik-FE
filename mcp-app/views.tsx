import type { ReactNode } from 'react';
import checkIcon from './icons/check.svg';
import chevron from './icons/chevron.svg';
import {
  CAFETERIA_NAME,
  MEAL_LABEL,
  type Current,
  type Day,
  type FeedbackInput,
  type Item,
  type Meal,
  type Menus,
  type Receipt,
} from './types';

/** 단색 아이콘에 글자색을 입힌다 (웹 화면 components/icons.tsx 와 같은 방식) */
export function Mask({ src, size }: { src: string; size: number }) {
  return (
    <span
      className="icon"
      aria-hidden="true"
      style={{ width: size, height: size, maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }}
    />
  );
}

const start = (hours: string | null) => hours?.split('~')[0] ?? '';
const end = (hours: string | null) => hours?.split('~')[1] ?? '';

/** "12/8 (화)" */
function dateLabel(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dow = '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${m}/${d} (${dow})`;
}

// ---------- M1 지금 운영 중인 식당 ----------

export function CurrentView({ data, onOpen }: { data: Current; onOpen: (code: Current['cafeterias'][number]['cafeteria_id']) => void }) {
  // 운영 중인 식당을 위로
  const list = [...data.cafeterias].sort((a, b) => Number(b.is_open) - Number(a.is_open));
  return (
    <div className="list">
      {list.map((c) => {
        const open = c.open_meals[0];
        const next = c.upcoming_meals[0];
        const label = open
          ? `${MEAL_LABEL[open.meal]} ${end(open.hours)}까지`
          : next
            ? `${MEAL_LABEL[next.meal]} ${start(next.hours)}부터`
            : '운영 종료';
        return open ? (
          <button key={c.cafeteria_id} type="button" className="list__row" onClick={() => onOpen(c.cafeteria_id)}>
            <span className="list__name">{c.name}</span>
            <span className="list__status">{label}</span>
            <Mask src={chevron} size={16} />
          </button>
        ) : (
          <div key={c.cafeteria_id} className="list__row list__row--off">
            <span className="list__name">{c.name}</span>
            <span className="list__status">{label}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------- M2·M3 식당 메뉴 ----------

function mealStatus(m: Meal): { text: string; open: boolean } {
  const name = MEAL_LABEL[m.meal];
  if (m.status === 'open') return { text: `${name} ${end(m.hours)}까지`, open: true };
  if (m.status === 'upcoming' && m.hours) return { text: `${name} ${start(m.hours)}부터`, open: false };
  return { text: m.hours ? `${name} ${m.hours}` : name, open: false };
}

/** "13:13 떡갈비 품절 → 돈가스 제공" 에서 시각만 굵게 */
function Notice({ text }: { text: string }) {
  const m = text.match(/^(\d{2}:\d{2}) (.*)$/);
  return (
    <p className="notice">
      {m ? (
        <>
          <b>{m[1]}</b>
          {m[2]}
        </>
      ) : (
        text
      )}
    </p>
  );
}

const SoldOut = () => <span className="badge">품절</span>;

function ItemName({ item }: { item: Item }) {
  return (
    <>
      <span className={item.status === 'sold_out' ? 'is-soldout' : undefined}>{item.name}</span>
      {item.status === 'sold_out' && <SoldOut />}
    </>
  );
}

function MealCard(props: { name: string; meal: Meal; fixed: boolean; footer?: ReactNode }) {
  const { meal } = props;
  const st = mealStatus(meal);
  const info = (
    <div className="menu__info">
      <p className="menu__title">
        <span>{props.name}</span>
        <span className={st.open ? 'menu__status' : 'menu__status menu__status--off'}>{st.text}</span>
      </p>
      {meal.notices.map((n) => (
        <Notice key={n} text={n} />
      ))}
      {props.fixed ? (
        // M3 교수회관: 옆으로 넘기는 메뉴 카드
        <div className="cards">
          {meal.items.map((i) => (
            <div key={i.name} className={`card${i.status === 'sold_out' ? ' card--soldout' : ''}`}>
              {i.status === 'sold_out' && <span className="badge badge--solid">품절</span>}
              <span>{i.name}</span>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* 좁을 때는 줄, 넓을 때(D1)는 칩으로 */}
          <ul className="rows">
            {meal.items.map((i) => (
              <li key={i.name}>
                <ItemName item={i} />
              </li>
            ))}
          </ul>
        </>
      )}
      {props.footer}
    </div>
  );
  if (props.fixed) return <section className="menu">{info}</section>;
  return (
    <section className="menu menu--photo">
      <div className="photo">{meal.photo_url ? <img src={meal.photo_url} alt="배식 사진" /> : '아직 사진이 올라오지 않았어요'}</div>
      {info}
    </section>
  );
}

export function MenuView({ data, onWeek }: { data: Menus; onWeek: (code: Day['cafeterias'][number]['cafeteria_id'], date: string) => void }) {
  if (data.days.length > 1) return <WeekView data={data} />;
  const day = data.days[0];
  const sections = day.cafeterias.flatMap((c) => c.meals.map((m) => ({ c, m })));
  if (!sections.length) return <p className="empty">그날 등록된 메뉴가 없어요</p>;
  return (
    <div className="stack">
      {sections.map(({ c, m }) => (
        <MealCard
          key={`${c.cafeteria_id}-${m.meal}`}
          name={c.name}
          meal={m}
          fixed={c.cafeteria_id === 'faculty_hall'} // 교수회관은 메뉴가 정해져 있어 카드로 넘겨 본다
          footer={
            <div className="menu__footer">
              <button type="button" onClick={() => onWeek(c.cafeteria_id, day.date)}>
                이번 주 메뉴 보기
              </button>
            </div>
          }
        />
      ))}
    </div>
  );
}

function WeekView({ data }: { data: Menus }) {
  const many = new Set(data.days.flatMap((d) => d.cafeterias.filter((c) => c.meals.length).map((c) => c.cafeteria_id))).size > 1;
  return (
    <div className="week">
      {data.days.map((d) => {
        const meals = d.cafeterias.flatMap((c) => c.meals.map((m) => ({ c, m })));
        return (
          <section key={d.date} className="week__day">
            <p className="week__date">{dateLabel(d.date)}</p>
            {meals.length === 0 && <p className="week__none">메뉴 없음</p>}
            {meals.map(({ c, m }) => (
              <div key={`${c.cafeteria_id}-${m.meal}`} className="week__meal">
                <p className="week__label">
                  {many ? `${c.name} ` : ''}
                  {MEAL_LABEL[m.meal]}
                </p>
                <div className="chips">
                  {m.items.map((i) => (
                    <span key={i.name} className={`chip${i.status === 'sold_out' ? ' is-soldout' : ''}`}>
                      {i.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

// ---------- M5 의견 보냄 ----------

export function ReceiptView({ data, input }: { data: Receipt; input: FeedbackInput }) {
  const service = input.type === 'service';
  const rows: [string, string][] = [];
  if (input.cafeteria_id) rows.push(['식당', CAFETERIA_NAME[input.cafeteria_id] ?? input.cafeteria_id]);
  if (input.meal) rows.push(['끼니', MEAL_LABEL[input.meal] ?? input.meal]);
  rows.push(['접수 번호', `#${data.receipt_id}`]);
  return (
    <div className="done">
      <p className="done__title">
        <img src={checkIcon} width={24} height={24} alt="" />
        {service ? '건의를 보냈어요' : '의견을 보냈어요'}
      </p>
      <div className="summary">
        {rows.map(([k, v]) => (
          <p key={k} className="summary__row">
            <span>{k}</span>
            <b>{v}</b>
          </p>
        ))}
      </div>
      {input.content && <p className="quote">"{input.content}"</p>}
    </div>
  );
}
