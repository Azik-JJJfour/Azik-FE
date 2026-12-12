import { useState } from 'react';
import { Segmented, TabBar, TopBar, useSnackbar } from '../components/ui';
import { STUDENT_TABS } from './data';

/** 배포한 MCP 서버 주소 (.env 의 VITE_MCP_URL). 아직 없으면 복사 버튼을 끈다 */
const MCP_URL = (import.meta.env.VITE_MCP_URL as string | undefined) || '';

type App = 'claude' | 'chatgpt' | 'etc';

const FIRST_STEP: Record<App, string> = {
  claude: '설정에서 커넥터 추가 열기',
  chatgpt: '설정에서 커넥터(앱) 만들기 열기',
  etc: 'MCP를 지원하는 AI 앱의 커넥터 설정 열기',
};

/** S5 AI 앱에서 JBOB 쓰기. 챗봇 횟수를 다 쓰면 서버가 이 주소(/claude-guide)로 안내한다 */
export default function GuidePage() {
  const [app, setApp] = useState<App>('claude');
  const snack = useSnackbar(104);

  async function copy() {
    try {
      await navigator.clipboard.writeText(MCP_URL);
      snack.show('주소를 복사했어요');
    } catch {
      snack.show('복사하지 못했어요. 주소를 길게 눌러 복사해 주세요');
    }
  }

  return (
    <div className="screen">
      <TopBar title="AI 앱에서 JBOB 쓰기" backTo="/more" />
      <div className="screen__body guide">
        <h2 className="guide__hero">
          "오늘 6호관 점심 뭐야?"
          <br />
          AI에게 바로 물어보세요
        </h2>
        <Segmented
          label="AI 앱"
          value={app}
          onChange={setApp}
          options={[
            { value: 'claude', label: 'Claude' },
            { value: 'chatgpt', label: 'ChatGPT' },
            { value: 'etc', label: '그 외' },
          ]}
        />
        <div className="guide-step">
          <span className="step__num">1</span>
          <div className="guide-step__body">{FIRST_STEP[app]}</div>
        </div>
        <div className="guide-step">
          <span className="step__num">2</span>
          <div className="guide-step__body">
            커스텀 커넥터에 주소 붙여넣기
            <div className="url-box">
              <code>{MCP_URL || 'https://(배포 후 확정)/mcp'}</code>
              <button type="button" onClick={copy} disabled={!MCP_URL}>
                복사
              </button>
            </div>
          </div>
        </div>
        <div className="guide-step">
          <span className="step__num">3</span>
          <div className="guide-step__body">
            대화창에서 물어보기
            <p>"교수회관 지금 품절된 거 있어?"</p>
          </div>
        </div>
      </div>
      <TabBar tabs={STUDENT_TABS} />
      {snack.node}
    </div>
  );
}
