import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { LangPicker } from '../components/LangPicker';
import { Switch } from '../components/Switch';
import { TabBar, TopBar } from '../components/ui';
import { t, tr } from '../lib/i18n';
import { pushAvailability, setStudentPush, studentPush } from '../lib/push';
import { STUDENT_TABS, TODAY, useMenus } from './data';

/**
 * 알림 받기 (#253): 식당마다 켜면 그 식당의 첫 배식 사진·품절·공지를 푸시로 받는다.
 * 아이폰은 홈 화면에 추가한 앱에서만 받을 수 있어 그 안내를 먼저 보여 준다
 */
export default function PushPage() {
  const data = useMenus(TODAY);
  const [ids, setIds] = useState(studentPush);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const can = pushAvailability();

  async function toggle(id: number) {
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
    setBusy(id);
    setError('');
    try {
      await setStudentPush(next);
      setIds(next);
    } catch (e) {
      setError(e instanceof Error && e.message === '알림을 허용해야 받을 수 있어요' ? t(e.message) : t('알림을 켜지 못했어요. 잠시 뒤 다시 해 주세요'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="screen">
      <TopBar title={t('알림 받기')} backTo="/more" action={<LangPicker />} />
      <div className="screen__body screen__body--tight">
        <p className="push-lead">{t('식당을 켜 두면 배식 사진이 올라오거나 품절·공지가 생길 때 알려 드려요')}</p>
        {can === 'install' && (
          <p className="push-note">
            {t('아이폰은 홈 화면에 추가한 JBOB에서 알림을 받을 수 있어요')} <Link to="/install">{t('홈 화면에 추가하기')}</Link>
          </p>
        )}
        {can === 'denied' && <p className="push-note">{t('알림이 꺼져 있어요. 휴대폰 설정에서 JBOB 알림을 허용해 주세요')}</p>}
        {can === 'off' && <p className="push-note">{t('이 브라우저에서는 알림을 받을 수 없어요')}</p>}
        {can === 'ok' && (
          <div className="more-list">
            {data?.cafeterias.map((c) => (
              <div key={c.id} className="menu-row">
                <span>{tr(c.name, c.name_tr)}</span>
                <Switch label={tr(c.name, c.name_tr)} on={ids.includes(c.id)} busy={busy === c.id} onChange={() => toggle(c.id)} />
              </div>
            ))}
          </div>
        )}
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
