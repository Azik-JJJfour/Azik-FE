import { useState, type CSSProperties } from 'react';
import { FIXED_PHOTOS } from '../src/student/fixedPhotos';
import checkIcon from './icons/check.svg';
import chevron from './icons/chevron.svg';
import {
  CAFETERIA_NAME,
  mealName,
  type Code,
  type Current,
  type Day,
  type FeedbackInput,
  type Item,
  type Meal,
  type Menus,
  type Receipt,
} from './types';

/** 교수회관 고정 메뉴 사진은 웹 화면(public/menu/faculty)에 있는 것을 그대로 쓴다. 카드는 ui:// 라 전체 주소가 필요하다 */
const SITE = 'https://jbob-rose.vercel.app';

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
          ? `${mealName(open.meal, c.cafeteria_id)} ${end(open.hours)}까지`
          : next
            ? `${mealName(next.meal, c.cafeteria_id)} ${start(next.hours)}부터`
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

function mealStatus(m: Meal, code: Code): { text: string; open: boolean } {
  const name = mealName(m.meal, code);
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

/** 기본으로 보여줄 끼니: 운영 중 → 곧 여는 끼니 → 마지막 끼니 */
function defaultMeal(meals: Meal[]): Meal['meal'] {
  return (meals.find((m) => m.status === 'open') ?? meals.find((m) => m.status === 'upcoming') ?? meals[meals.length - 1]).meal;
}

/** 식당 하나: 끼니가 여러 개면 탭으로 하나씩 (카드가 길어지지 않게) */
function CafeteriaCard(props: { code: Code; name: string; meals: Meal[]; fixed: boolean; onWeek: () => void }) {
  const [picked, setPicked] = useState(() => defaultMeal(props.meals));
  const meal = props.meals.find((m) => m.meal === picked) ?? props.meals[0];
  const st = mealStatus(meal, props.code);
  return (
    <section className={`menu${meal.photo_url && !props.fixed ? ' menu--photo' : ''}`}>
      {meal.photo_url && !props.fixed && (
        <div className="photo">
          <img src={meal.photo_url} alt={`${mealName(meal.meal, props.code)} 배식 사진`} />
        </div>
      )}
      <div className="menu__info">
        <p className="menu__title">
          <span>{props.name}</span>
          <span className={st.open ? 'menu__status' : 'menu__status menu__status--off'}>{st.text}</span>
        </p>
        {props.meals.length > 1 && (
          <div className="tabs" role="group" aria-label="끼니">
            {props.meals.map((m) => (
              <button key={m.meal} type="button" className="tab" aria-pressed={m.meal === meal.meal} onClick={() => setPicked(m.meal)}>
                {mealName(m.meal, props.code)}
                {m.items.some((i) => i.status === 'sold_out') && <span className="tab__dot" aria-label="품절 있음" />}
              </button>
            ))}
          </div>
        )}
        {meal.notices.map((n) => (
          <Notice key={n} text={n} />
        ))}
        {props.fixed ? (
          // M3 교수회관: 옆으로 넘기는 메뉴 카드
          <div className="cards">
            {meal.items.map((i) => (
              <div
                key={i.name}
                className={`card${i.status === 'sold_out' ? ' card--soldout' : ''}`}
                style={FIXED_PHOTOS[i.name] ? ({ '--photo': `url(${SITE}${FIXED_PHOTOS[i.name]}) center / cover` } as CSSProperties) : undefined}
              >
                {i.status === 'sold_out' && <span className="badge badge--solid">품절</span>}
                <span>{i.name}</span>
              </div>
            ))}
          </div>
        ) : (
          // 좁을 때는 줄, 넓을 때(D1)는 칩으로
          <ul className="rows">
            {meal.items.map((i) => (
              <li key={i.name}>
                <ItemName item={i} />
              </li>
            ))}
          </ul>
        )}
        <div className="menu__footer">
          <button type="button" onClick={props.onWeek}>
            이번 주 메뉴 보기
          </button>
        </div>
      </div>
    </section>
  );
}

export function MenuView({ data, onWeek }: { data: Menus; onWeek: (code: Day['cafeterias'][number]['cafeteria_id'], date: string) => void }) {
  if (data.days.length > 1) return <WeekView data={data} />;
  const day = data.days[0];
  const list = day.cafeterias.filter((c) => c.meals.length);
  if (!list.length) return <p className="empty">그날 등록된 메뉴가 없어요</p>;
  return (
    <div className="stack">
      {list.map((c) => (
        <CafeteriaCard
          key={c.cafeteria_id}
          code={c.cafeteria_id}
          name={c.name}
          meals={c.meals}
          fixed={c.cafeteria_id === 'faculty_hall'} // 교수회관은 메뉴가 정해져 있어 카드로 넘겨 본다
          onWeek={() => onWeek(c.cafeteria_id, day.date)}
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
                  {mealName(m.meal, c.cafeteria_id)}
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
  if (input.meal) rows.push(['끼니', mealName(input.meal, input.cafeteria_id)]);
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
