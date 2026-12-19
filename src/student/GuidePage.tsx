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
 * AI가 JBOB 정보로 골라준다는 걸 보여준다. 마지막은 의견 보내기 (JBOB 채팅의 추천 질문처럼 4개)
 */
const EXAMPLES = [
  '3시 수업 전에 30분 안에 먹고 올 수 있는 데 있어?',
  '어제 저녁에 고기 먹었는데, 오늘 점심은 뭐가 좋을까?',
  '매운 거 못 먹는 친구랑 같이 갈 만한 식당 골라줘',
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
    // 2026년 10월쯤 개발자 모드가 없어지고 플러그인 화면에서 직접 MCP 서버를 추가한다 (OpenAI 도움말 'Add custom MCP server')
    plan: 'Pro, Business, Enterprise 요금제에서 쓸 수 있어요. 무료와 Plus는 아직 직접 추가할 수 없어요.',
    steps: [
      {
        title: 'ChatGPT 플러그인 화면 열기',
        desc: 'PC 브라우저에서 열어 주세요. 휴대폰 앱에서는 추가할 수 없어요.',
        link: { href: 'https://chatgpt.com/plugins', label: 'chatgpt.com 플러그인' },
      },
      { title: '+ → Add custom MCP server', desc: 'Business 요금제는 워크스페이스 관리자만 추가할 수 있어요.' },
      { title: '이름은 JBOB, 아래 주소 붙여넣기', desc: '인증은 No authentication으로 골라요.', url: true },
      { title: '안내를 확인하고 플러그인으로 만들기', desc: '확인 칸을 누르고 Create as a plugin을 누른 뒤 설치해요.' },
      { title: '새 대화에서 @JBOB 부르기', desc: '대화창에 @를 입력하고 JBOB을 골라 물어봐요.' },
    ],
    note: 'Pro 요금제는 읽기만 돼서 의견 보내기는 안 돼요.',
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
        <section>
          <p className="guide__lead">{t('Claude나 ChatGPT에 JBOB을 한 번 연결해 두면, 대화하다가 메뉴와 품절을 바로 알려줘요.')}</p>
        </section>

        {/* 앱별 연결 방법 (홈 화면에 추가하기와 같은 모양) */}
        <section>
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

        {/* 질문 예시: 눌러서 복사 (JBOB 채팅의 추천 질문과 같은 모양) */}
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

        <section>
          <h3 className="guide__title">{t('자주 묻는 것')}</h3>
          <div className="faq">
            <details>
              <summary>
                {t('연결하면 무엇을 할 수 있나요?')} <Icon name="chevron" />
              </summary>
              <p>{t('지금 문 연 식당과 품절, 오늘과 이번 주 메뉴를 알려줘요. "국이 짰다고 전해줘"라고 하면 식당에 의견도 보내요.')}</p>
            </details>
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
