import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import { Icon } from '../components/icons';
import { Jebap } from '../components/Jebap';
import { LangPicker } from '../components/LangPicker';
import { TabBar, TopBar, useSnackbar } from '../components/ui';
import { lang, t } from '../lib/i18n';
import { STUDENT_TABS } from './data';

type Kind = 'idea' | 'bug';

const KINDS: { value: Kind; label: string; placeholder: string }[] = [
  { value: 'idea', label: '서비스 건의', placeholder: '서비스에 바라는 점이나 오류를 알려주세요' },
  { value: 'bug', label: '오류 신고', placeholder: '어느 화면에서 무엇이 잘못됐는지 적어주세요' },
];

/**
 * S4 건의, 오류 신고. 백엔드 종류는 service 하나라 오류 신고는 글 앞에 [오류 신고]를 붙인다.
 * 주간 메뉴의 '알려주기'로 오면 ?kind=bug&about=어느 메뉴&back=돌아갈 주소 가 붙는다. about 은 글 앞에 함께 보낸다
 * ponytail: 화면 캡처 첨부(S4-2)는 API가 사진을 받지 않아서 뺐다
 */
export default function FeedbackPage() {
  const [params] = useSearchParams();
  const [kind, setKind] = useState<Kind>(params.get('kind') === 'bug' ? 'bug' : 'idea');
  const about = params.get('about')?.slice(0, 60) ?? '';
  // 다른 사이트로 나가는 주소는 받지 않는다
  const back = params.get('back');
  const backTo = back?.startsWith('/') && !back.startsWith('//') ? back : '/more';
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const snack = useSnackbar(104);

  async function send() {
    setSending(true);
    try {
      const body = about ? `[${about}] ${text.trim()}` : text.trim();
      const content = kind === 'bug' ? `[오류 신고] ${body}` : body;
      await api.postFeedback({ kind: 'service', content });
      setSent(true);
    } catch (e) {
      snack.show(e instanceof Error && lang() === 'ko' ? e.message : t('보내지 못했어요. 잠시 뒤 다시 해 주세요.'));
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="screen">
        <TopBar title={t('건의, 오류 신고')} backTo={backTo} />
        <div className="done">
          <Icon name="checkCircle" />
          <p className="done__title">{t(kind === 'bug' ? '오류 신고를 보냈어요' : '건의를 보냈어요')}</p>
          <p className="done__sub">{t('확인하고 반영할게요')}</p>
        </div>
        <div className="bottom-cta">
          <Link to="/" className="btn btn--primary">
            {t('홈으로')}
          </Link>
        </div>
        <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} wideOnly />
      </div>
    );
  }

  const current = KINDS.find((k) => k.value === kind)!;
  return (
    <div className="screen">
      <TopBar title={t('건의, 오류 신고')} backTo={backTo} />
      <div className="screen__body">
        {/* 개발팀 인사: 제밥이가 말풍선으로 말하는 모양 */}
        <div className="fb-intro">
          <Jebap ai className="jebap--color fb-intro__jebap" />
          <div className="fb-intro__bubble">
            <b>{t('안녕하세요, JBOB 개발팀입니다.')}</b>
            <p>{t('보내주신 건의와 오류 신고는 JBOB을 더 좋은 서비스로 만드는 데 도움이 됩니다.')}</p>
            <p>{t('메뉴가 실제와 다르거나, 화면이 어색하거나, 오류가 발생하는 것처럼 자잘한 것도 편하게 알려주시면 감사하겠습니다!')}</p>
          </div>
        </div>
        <p className="section-label">{t('종류')}</p>
        <div className="chips" style={{ paddingTop: 8 }}>
          {KINDS.map((k) => (
            <button key={k.value} type="button" className="chip" aria-pressed={k.value === kind} onClick={() => setKind(k.value)}>
              {t(k.label)}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 24 }}>
          <span className="section-label">{t('내용')}</span>
          {about && <span className="about-chip">{about}</span>}
          <textarea
            className="textarea"
            style={{ height: 150 }}
            maxLength={1000}
            placeholder={t(about ? '실제로는 어떤 메뉴였는지 알려주세요' : current.placeholder)}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
      <div className="bottom-cta">
        <button type="button" className="btn btn--primary" disabled={!text.trim() || sending} onClick={send}>
          {t(sending ? '보내는 중' : '보내기')}
        </button>
      </div>
      {snack.node}
      <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} wideOnly />
    </div>
  );
}
