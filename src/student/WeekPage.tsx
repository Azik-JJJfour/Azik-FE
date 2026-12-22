import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LangPicker } from '../components/LangPicker';
import { Footer } from '../components/Footer';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { closureBanners } from './closures';
import { Banners } from './HomeBanners';
import { STUDENT_TABS, TODAY, useMenus } from './data';
import WeekView from './WeekView';

/** 주간 메뉴 탭: 식당을 고르고 이번 주·다음 주 메뉴를 본다. 메뉴가 늘 같은 식당(교수회관)은 맨 뒤에 둔다.
 * 맨 위(식당 버튼 위)에 식당 휴무 안내 배너. 누르면 그 식당으로 바뀐다 */
export default function WeekPage() {
  const data = useMenus(TODAY);
  const [params, setParams] = useSearchParams();
  const list = [...(data?.cafeterias ?? [])].sort((a, b) => Number(a.menu_fixed) - Number(b.menu_fixed));
  const picked = list.find((c) => c.id === Number(params.get('c'))) ?? list[0];
  // 다른 화면에서 뒤쪽 식당(교수회관 등)을 골라 들어오면 그 버튼이 보이게 옆으로 민다
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chips.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }, [picked?.id]);

  return (
    <div className="screen">
      <TopBar title={t('주간 메뉴')} action={<LangPicker />} />
      <div className="screen__body screen__body--tight">
        <Banners banners={closureBanners(list, (id) => `/week?c=${id}`, true)} />
        {/* 번역하면 이름이 길어져서 줄을 바꾸지 않고 옆으로 밀어 본다 */}
        <div ref={chips} className="chips chips--scroll">
          {list.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={c.id === picked?.id}
              onClick={() => setParams({ c: String(c.id) }, { replace: true })}
            >
              {tr(c.name, c.name_tr)}
            </button>
          ))}
        </div>
        {picked && <WeekView key={picked.id} cafeteria={picked} />}
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
