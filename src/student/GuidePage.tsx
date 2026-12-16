import { useState } from 'react';
import { Icon } from '../components/icons';
import { LangPicker } from '../components/LangPicker';
import { Footer } from '../components/Footer';
import { Segmented, TabBar, TopBar, useSnackbar } from '../components/ui';
import { t } from '../lib/i18n';
import { STUDENT_TABS } from './data';

/** 배포한 MCP 서버 주소 (.env 의 VITE_MCP_URL). 아직 없으면 복사 버튼을 끈다 */
const MCP_URL = (import.meta.env.VITE_MCP_URL as string | undefined) || '';

type App = 'claude' | 'chatgpt';

/**
 * 눌러서 복사하는 질문 예시. 메뉴를 그냥 묻는 것보다 내 상황(시간표, 입맛, 운동, 같이 먹는 사람)을 말하면
 * AI가 JBOB 정보로 골라준다는 걸 보여준다. 마지막은 의견 보내기
 */
const EXAMPLES = [
  '3시 수업 전에 30분 안에 먹고 올 수 있는 데 있어?',
  '어제 저녁에 고기 먹었는데, 오늘 점심은 뭐가 좋을까?',
  '운동 끝나고 단백질 많은 거 먹고 싶어. 오늘 어디 가면 돼?',
  '매운 거 못 먹는 친구랑 같이 갈 만한 식당 골라줘',
  '이번 주 메뉴 보고 꼭 가야 하는 날 하나만 찍어줘',
  '오늘 6호관 국이 너무 짰어. 식당에 좀 전해줘',
];

/** 앱마다: 요금제, 단계. 메뉴 이름은 각 앱 도움말 기준 (Claude: Customize > Connectors, ChatGPT: Settings > Apps & Connectors) */
const APPS: Record<App, { plan: string; steps: { title: string; desc?: string; url?: boolean; link?: { href: string; label: string } }[]; note?: string }> = {
  claude: {
    plan: '무료 요금제도 돼요. 무료는 직접 추가하는 커넥터를 1개까지 쓸 수 있어요.',
    steps: [
      {
        title: 'Claude 커넥터 설정 열기',
        desc: 'PC나 휴대폰 브라우저에서 열어 주세요. 휴대폰 앱에서는 아직 추가가 어려워요.',
        link: { href: 'https://claude.ai/customize/connectors', label: 'claude.ai 커넥터 설정' },
      },
      { title: '추가 → 커스텀 커넥터 추가', desc: '오른쪽 위 추가 버튼을 누르면 나와요.' },
      { title: '이름은 JBOB, 아래 주소 붙여넣기', desc: '붙여넣고 계속을 눌러요.', url: true },
      { title: '로그인 방식은 그대로 두고 추가', desc: 'JBOB은 로그인이 필요 없어요. 처음 골라진 대로 두면 돼요.' },
      { title: '새 대화에서 물어보기', desc: '대화창 왼쪽 아래 + → 커넥터에서 JBOB이 켜져 있는지 확인해 주세요.' },
    ],
  },
  chatgpt: {
    plan: 'Plus, Pro 같은 유료 요금제에서 개발자 모드를 켜야 해요. 무료 요금제는 아직 안 돼요.',
    steps: [
      {
        title: 'ChatGPT 설정 → 앱 및 커넥터',
        desc: 'PC 브라우저에서 chatgpt.com 에 들어가 주세요.',
        link: { href: 'https://chatgpt.com', label: 'chatgpt.com' },
      },
      { title: '고급 설정 → 개발자 모드 켜기', desc: '앱 및 커넥터 화면 맨 아래에 있어요.' },
      { title: '만들기 → 이름은 JBOB, 주소 붙여넣기', desc: '인증은 없음으로 고르고 만들어요.', url: true },
      { title: '새 대화에서 JBOB 고르고 물어보기', desc: '대화창 + 버튼에서 JBOB을 골라 주세요.' },
    ],
    note: 'Plus, Pro 요금제는 읽기만 돼서 의견 보내기는 안 될 수 있어요.',
  },
};

/** S5 AI 앱에서 JBOB 쓰기. 챗봇 횟수를 다 쓰면 서버가 이 주소(/claude-guide)로 안내한다 */
export default function GuidePage() {
  const [app, setApp] = useState<App>('claude');
  const snack = useSnackbar(104);
  const guide = APPS[app];

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      snack.show(done);
    } catch {
      snack.show(t('복사하지 못했어요. 길게 눌러 복사해 주세요'));
    }
  }

  return (
    <div className="screen">
      <TopBar title={t('AI 앱에서 JBOB 쓰기')} backTo="/more" />
      <div className="screen__body guide">
        {/* 1. 무엇을 얻는지: 한 줄 소개와 대화 예시 */}
        <section>
          <h2 className="guide__hero">{t('평소 쓰는 AI 앱에서 학식을 물어보세요')}</h2>
          <p className="guide__lead">{t('Claude나 ChatGPT에 JBOB을 한 번 연결해 두면, 대화하다가 메뉴와 품절을 바로 알려줘요.')}</p>
          <div className="guide-demo" aria-label={t('대화 예시')}>
            <p className="bubble bubble--me">{t('1시에 수업 끝나는데, 맵지 않은 걸로 점심 먹을 데 있어?')}</p>
            <p className="bubble bubble--bot">{t('6호관 중식이 1시 반까지 해요. 맵지 않은 메뉴는 이거예요. 계란말이는 방금 품절됐어요.')}</p>
            <div className="guide-demo__card">
              <p className="guide-demo__head">
                <b>{t('6호관 중식')}</b>
                <span>11:30~13:30</span>
              </p>
              <ul>
                <li>{t('돈가스')}</li>
                <li>{t('된장찌개')}</li>
                <li className="is-soldout">
                  {t('계란말이')} <span>{t('품절')}</span>
                </li>
              </ul>
            </div>
            <p className="guide-demo__caption">{t('내 상황을 말하면 AI가 JBOB에서 메뉴와 운영 시간을 찾아 골라줘요 (예시)')}</p>
          </div>
        </section>

        {/* 2. 할 수 있는 일: MCP 도구 3개 */}
        <section>
          <h3 className="guide__title">{t('연결하면 할 수 있는 일')}</h3>
          <ul className="guide-can">
            <li>
              <Icon name="tabHome" />
              <div>
                <b>{t('지금 문 연 식당과 품절')}</b>
                <span>{t('어디가 열었는지, 다 떨어진 메뉴는 뭔지')}</span>
              </div>
            </li>
            <li>
              <Icon name="tabWeek" />
              <div>
                <b>{t('오늘 메뉴와 이번 주 메뉴')}</b>
                <span>{t('식당 하나만, 또는 전체를 한 번에')}</span>
              </div>
            </li>
            <li>
              <Icon name="message" />
              <div>
                <b>{t('식당에 의견 보내기')}</b>
                <span>{t('"국이 짰다고 전해줘"라고 하면 식당에 전달돼요')}</span>
              </div>
            </li>
          </ul>
        </section>

        {/* 3. 시작 전에 */}
        <section className="guide-before">
          <h3 className="guide__title">{t('시작 전에 알아두세요')}</h3>
          <ul>
            <li>{t('PC나 브라우저에서 한 번만 연결하면, 같은 계정의 휴대폰 앱에서도 써요.')}</li>
            <li>{t('1~2분이면 끝나요.')}</li>
            <li>{t('로그인이나 학번 같은 개인정보는 묻지 않아요.')}</li>
          </ul>
        </section>

        {/* 4. 앱별 연결 방법 */}
        <section>
          <h3 className="guide__title">{t('연결하는 방법')}</h3>
          <Segmented
            label={t('AI 앱')}
            value={app}
            onChange={setApp}
            options={[
              { value: 'claude', label: 'Claude' },
              { value: 'chatgpt', label: 'ChatGPT' },
            ]}
          />
          <p className="guide__plan">{t(guide.plan)}</p>
          <ol className="guide-steps">
            {guide.steps.map((s, i) => (
              <li key={i} className="guide-step">
                <span className="step__num">{i + 1}</span>
                <div className="guide-step__body">
                  {t(s.title)}
                  {s.desc && <p>{t(s.desc)}</p>}
                  {s.link && (
                    <a className="guide-step__link" href={s.link.href} target="_blank" rel="noreferrer">
                      {t('{label} 열기', { label: t(s.link.label) })} <Icon name="chevron" />
                    </a>
                  )}
                  {s.url && (
                    <div className="url-box">
                      <code>{MCP_URL || 'https://(배포 후 확정)/mcp'}</code>
                      <button type="button" onClick={() => copy(MCP_URL, t('주소를 복사했어요'))} disabled={!MCP_URL}>
                        {t('복사')}
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
          {guide.note && <p className="guide__note">{t(guide.note)}</p>}
        </section>

        {/* 5. 질문 예시: 눌러서 복사 */}
        <section>
          <h3 className="guide__title">{t('이렇게 물어보세요')}</h3>
          <p className="guide__sub">{t('메뉴만 묻지 말고 내 상황을 같이 말해 보세요. 누르면 복사돼요.')}</p>
          <div className="suggestions guide-examples">
            {EXAMPLES.map((q) => t(q)).map((q) => (
              <button key={q} type="button" className="suggestion" onClick={() => copy(q, t('질문을 복사했어요'))}>
                {q}
              </button>
            ))}
          </div>
        </section>

        {/* 6. 자주 묻는 것 */}
        <section>
          <h3 className="guide__title">{t('자주 묻는 것')}</h3>
          <div className="faq">
            <details>
              <summary>
                {t('휴대폰 앱에는 추가하는 메뉴가 없어요')} <Icon name="chevron" />
              </summary>
              <p>{t('휴대폰 앱에서는 아직 직접 추가하기가 어려워요. PC나 휴대폰 브라우저로 Claude, ChatGPT 웹사이트에 들어가 연결해 주세요. 한 번 연결하면 휴대폰 앱에서도 바로 써요.')}</p>
            </details>
            <details>
              <summary>
                {t('연결했는데 학식 얘기를 못 알아들어요')} <Icon name="chevron" />
              </summary>
              <p>{t('새 대화를 열고 JBOB이 켜져 있는지 확인해 주세요. 질문에 "제주대 학식", "6호관"처럼 식당 이름을 넣으면 더 잘 찾아요.')}</p>
            </details>
            <details>
              <summary>
                {t('돈이 드나요?')} <Icon name="chevron" />
              </summary>
              <p>{t('JBOB은 무료예요. 다만 AI 앱 요금제에 따라 연결이 안 될 수 있어요. 위의 앱별 안내를 확인해 주세요.')}</p>
            </details>
            <details>
              <summary>
                {t('제 대화 내용을 JBOB이 보나요?')} <Icon name="chevron" />
              </summary>
              <p>{t('AI가 학식 정보가 필요할 때만 JBOB에 메뉴를 물어봐요. 이름이나 학번은 받지 않고, 의견은 "전해줘"라고 할 때만 식당에 보내요.')}</p>
            </details>
          </div>
        </section>
        <Footer />
      </div>
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
      {snack.node}
    </div>
  );
}
