import { Link } from 'react-router-dom';
import { mealState } from '../api/status';
import { mealWord } from '../api/types';
import { Icon } from '../components/icons';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { isRated, menusOf, STUDENT_TABS, TODAY, useMenus } from './data';

/**
 * 식당 평가 고르기 (홈 '오늘 먹은 식당 어땠나요?' 배너): 평가는 식당마다, 끼니마다 따로라서 식당과 끼니를 고른다.
 * 식당마다 오늘 지난 끼니(운영 중이거나 끝난 끼니, 메뉴가 올라온 것) 버튼을 보여 주고, 누르면 그 끼니 평가 화면으로 간다.
 * 평가할 끼니가 없는 식당(아직 운영 전, 메뉴가 안 올라옴)은 아래에 흐리게 둔다
 */
export default function RatePickPage() {
  const data = useMenus(TODAY);
  const rows = (data?.cafeterias ?? [])
    .map((c) => {
      const meals = menusOf(data?.days, c.id)?.meals.filter((m) => m.items.length) ?? [];
      const started = meals.filter((m) => mealState(c, m.meal_type) === 'open' || mealState(c, m.meal_type) === 'closed').map((m) => m.meal_type);
      return { c, started, noMenu: !meals.length };
    })
    .sort((a, b) => Number(!a.started.length) - Number(!b.started.length));
  const anyRated = rows.some(({ c, started }) => started.some((m) => isRated(c.id, m)));

  return (
    <div className="screen">
      <TopBar title={t('식당 평가하기')} backTo="/" />
      <div className="screen__body screen__body--tight">
        <p className="rate-pick__lead">{t('오늘 먹은 식당과 끼니를 골라 주세요')}</p>
        <p className="rate-pick__sub">{t('평가는 JBOB 운영진이 확인한 뒤 식당에 전해져요')}</p>
        <ul className="rate-pick">
          {rows.map(({ c, started, noMenu }) => (
            <li key={c.id} className={`rate-pick__row${started.length ? '' : ' rate-pick__row--off'}`}>
              <p className="rate-pick__name">{tr(c.name, c.name_tr)}</p>
              {started.length ? (
                <div className="rate-pick__meals">
                  {started.map((m) => {
                    const done = isRated(c.id, m);
                    return (
                      <Link
                        key={m}
                        to={`/cafeterias/${c.id}/rate?meal=${m}&back=pick`}
                        className={`chip${done ? ' chip--done' : ''}`}
                        aria-label={done ? `${mealWord(m, c.meal_types)}, ${t('평가 남김, 수정하기')}` : undefined}
                      >
                        {done && <Icon name="check" />}
                        {mealWord(m, c.meal_types)}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <small>{t(noMenu ? '오늘 올라온 메뉴가 없어요' : '아직 평가할 끼니가 없어요')}</small>
              )}
            </li>
          ))}
        </ul>
        {anyRated && <p className="rate-pick__hint">{t('체크 표시는 이미 평가한 끼니예요. 누르면 고칠 수 있어요')}</p>}
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
