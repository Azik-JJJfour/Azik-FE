import { useState } from 'react';
import { LangPicker } from '../components/LangPicker';
import { Footer } from '../components/Footer';
import { Segmented, TabBar, TopBar } from '../components/ui';
import { t } from '../lib/i18n';
import { STUDENT_TABS } from './data';

type Phone = 'ios' | 'android';

/** 휴대폰마다 홈 화면에 추가하는 순서. 제목은 누르는 것, 설명은 어디 있는지 */
const STEPS: Record<Phone, { title: string; desc?: string }[]> = {
  ios: [
    { title: 'Safari에서 JBOB 열기', desc: '카카오톡 같은 앱 안에서 열었다면 오른쪽 아래 메뉴에서 Safari로 열어 주세요' },
    { title: '공유 버튼 누르기', desc: '화면 아래(아이패드는 위)에 있는, 네모에서 화살표가 위로 나온 버튼이에요' },
    { title: '홈 화면에 추가 누르기', desc: '목록을 조금 내리면 있어요' },
    { title: '오른쪽 위 추가 누르기', desc: '홈 화면에 JBOB 아이콘이 생겨요' },
  ],
  android: [
    { title: 'Chrome에서 JBOB 열기', desc: '카카오톡 같은 앱 안에서 열었다면 다른 브라우저로 열기를 눌러 Chrome으로 열어 주세요' },
    { title: '오른쪽 위 ⋮ 메뉴 누르기' },
    { title: '홈 화면에 추가 또는 앱 설치 누르기', desc: '휴대폰에 따라 이름이 달라요' },
    { title: '설치 또는 추가 누르기', desc: '홈 화면에 JBOB 아이콘이 생겨요' },
  ],
};

/** 더보기 > 홈 화면에 추가하는 방법: 아이폰·안드로이드를 골라 순서를 본다. 지금 쓰는 휴대폰을 먼저 골라 둔다 */
export default function InstallPage() {
  const [phone, setPhone] = useState<Phone>(() => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'ios' : 'android'));
  const installed = window.matchMedia('(display-mode: standalone)').matches;
  return (
    <div className="screen">
      <TopBar title={t('홈 화면에 추가하기')} backTo="/more" />
      <div className="screen__body guide">
        <section>
          <p className="guide__lead">{t('홈 화면에 추가하면 앱처럼 아이콘을 눌러 바로 열 수 있어요')}</p>
          {installed && <p className="guide__plan">{t('지금 홈 화면에 추가한 JBOB으로 보고 있어요')}</p>}
        </section>
        <section>
          <Segmented
            label={t('휴대폰')}
            value={phone}
            onChange={setPhone}
            options={[
              { value: 'ios', label: t('아이폰') },
              { value: 'android', label: t('안드로이드') },
            ]}
          />
          <ol className="guide-steps">
            {STEPS[phone].map((s, i) => (
              <li key={s.title} className="guide-step">
                <span className="step__num">{i + 1}</span>
                <div className="guide-step__body">
                  {t(s.title)}
                  {s.desc && <p>{t(s.desc)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
    </div>
  );
}
