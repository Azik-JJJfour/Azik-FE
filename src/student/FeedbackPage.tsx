import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Icon } from '../components/icons';
import { TopBar, useSnackbar } from '../components/ui';

type Kind = 'idea' | 'bug';

const KINDS: { value: Kind; label: string; placeholder: string }[] = [
  { value: 'idea', label: '서비스 건의', placeholder: '서비스에 바라는 점이나 오류를 알려주세요' },
  { value: 'bug', label: '오류 신고', placeholder: '어느 화면에서 무엇이 잘못됐는지 적어주세요' },
];

/**
 * S4 건의, 오류 신고. 백엔드 종류는 service 하나라 오류 신고는 글 앞에 [오류 신고]를 붙인다.
 * ponytail: 화면 캡처 첨부(S4-2)는 API가 사진을 받지 않아서 뺐다
 */
export default function FeedbackPage() {
  const [kind, setKind] = useState<Kind>('idea');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const snack = useSnackbar(104);

  async function send() {
    setSending(true);
    try {
      const content = kind === 'bug' ? `[오류 신고] ${text.trim()}` : text.trim();
      await api.postFeedback({ kind: 'service', content });
      setSent(true);
    } catch (e) {
      snack.show(e instanceof Error ? e.message : '보내지 못했어요. 잠시 뒤 다시 해 주세요.');
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="screen">
        <TopBar title="건의, 오류 신고" backTo="/more" />
        <div className="done">
          <Icon name="checkCircle" />
          <p className="done__title">{kind === 'bug' ? '오류 신고를 보냈어요' : '건의를 보냈어요'}</p>
          <p className="done__sub">확인하고 반영할게요</p>
        </div>
        <div className="bottom-cta">
          <Link to="/" className="btn btn--primary">
            홈으로
          </Link>
        </div>
      </div>
    );
  }

  const current = KINDS.find((k) => k.value === kind)!;
  return (
    <div className="screen">
      <TopBar title="건의, 오류 신고" backTo="/more" />
      <div className="screen__body">
        <p className="section-label">종류</p>
        <div className="chips" style={{ paddingTop: 8 }}>
          {KINDS.map((k) => (
            <button key={k.value} type="button" className="chip" aria-pressed={k.value === kind} onClick={() => setKind(k.value)}>
              {k.label}
            </button>
          ))}
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 24 }}>
          <span className="section-label">내용</span>
          <textarea
            className="textarea"
            style={{ height: 150 }}
            maxLength={1000}
            placeholder={current.placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
      <div className="bottom-cta">
        <button type="button" className="btn btn--primary" disabled={!text.trim() || sending} onClick={send}>
          {sending ? '보내는 중' : '보내기'}
        </button>
      </div>
      {snack.node}
    </div>
  );
}
