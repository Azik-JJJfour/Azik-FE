import { Link } from 'react-router-dom';
import { mealState } from '../api/status';
import { mealWord } from '../api/types';
import { Icon } from '../components/icons';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { isRated, menusOf, STUDENT_TABS, TODAY, useMenus } from './data';

/**
 * 식당 평가 고르기 (홈 '오늘 먹은 식당 어땠나요?' 배너): 평가는 식당마다 따로라서 먼저 식당을 고른다.
 * 고르면 그 식당에서 오늘 먹었을 끼니(운영 중이거나 끝난 끼니 중 가장 늦은 것)의 평가 화면으로 간다.
 * 아직 연 끼니가 없거나 메뉴가 안 올라온 식당은 고를 수 없게 아래에 흐리게 둔다
 */
export default function RatePickPage() {
  const data = useMenus(TODAY);
  const rows = (data?.cafeterias ?? [])
    .map((c) => {
      const meals = menusOf(data?.days, c.id)?.meals.filter((m) => m.items.length) ?? [];
      const meal = meals.filter((m) => mealState(c, m.meal_type) !== 'upcoming' && mealState(c, m.meal_type) !== 'off').at(-1)?.meal_type;
      return { c, meal, noMenu: !meals.length };
    })
    .sort((a, b) => Number(!a.meal) - Number(!b.meal));

  return (
    <div className="screen">
      <TopBar title={t('식당 평가하기')} backTo="/" />
      <div className="screen__body screen__body--tight">
        <p className="rate-pick__lead">{t('오늘 먹은 식당을 골라 주세요')}</p>
        <p className="rate-pick__sub">{t('평가는 JBOB 운영진이 확인한 뒤 식당에 전해져요')}</p>
        <nav className="more-list" aria-label={t('식당 평가하기')}>
          {rows.map(({ c, meal, noMenu }) =>
            meal ? (
              <Link key={c.id} to={`/cafeterias/${c.id}/rate?meal=${meal}&back=pick`} className="menu-row">
                <span>
                  {tr(c.name, c.name_tr)}
                  <small>
                    {isRated(c.id, meal) ? t('평가 남김, 수정하기') : t('오늘 {meal} 평가하기', { meal: mealWord(meal, c.meal_types) })}
                  </small>
                </span>
                <Icon name="chevron" />
              </Link>
            ) : (
              <div key={c.id} className="menu-row rate-pick__off" aria-disabled="true">
                <span>
                  {tr(c.name, c.name_tr)}
                  <small>{t(noMenu ? '오늘 올라온 메뉴가 없어요' : '아직 평가할 끼니가 없어요')}</small>
                </span>
              </div>
            ),
          )}
        </nav>
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
