import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { ApiError } from '../api/types';
import { Icon } from '../components/icons';
import { lang, t } from '../lib/i18n';
import { track } from '../lib/analytics';
import { LangPicker } from '../components/LangPicker';
import { Jebap } from '../components/Jebap';
import { Sheet, TabBar, TopBar } from '../components/ui';
import { handOffKeyboard } from '../lib/keyboard';
import { botCheck } from '../lib/turnstile';
import { kstDate } from '../api/time';
import { CHAT_PER_DAY, chatRemaining, saveChatRemaining, STUDENT_TABS } from './data';

interface Msg {
  from: 'me' | 'bot' | 'wait';
  text: string;
}

// 챗봇은 오늘 메뉴·품절·운영 시간·가격을 안다. '이런 것도 물어볼 수 있네' 싶게 내 사정을 담은 질문으로 보여준다
const SUGGESTIONS = ['2시에 수업 끝나는데 점심 먹을 데 있어?', '오늘 닭고기 나오는 식당 추천해줘', '매운 거 못 먹는데 6호관 저녁 괜찮아?'];

// 대화는 다른 탭에 다녀와도 남게 브라우저 창을 닫기 전까지 sessionStorage 에 둔다.
// 답을 기다리다 다른 탭으로 가도 답이 오면 여기에 들어가서, 돌아오면 보인다.
// 날짜(KST)가 바뀌면 지난 대화는 지운다. 메뉴가 바뀌어 어제 답은 틀린 정보가 되고, 질문 횟수도 새로 시작한다
const CHAT_KEY = 'jbob.chat';
const listeners = new Set<() => void>();
let chatDate = kstDate();
let chat: Msg[] = loadChat();

function loadChat(): Msg[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CHAT_KEY) ?? 'null') as { date: string; msgs: Msg[] } | null;
    if (!saved || saved.date !== chatDate || !Array.isArray(saved.msgs)) return [];
    // 답을 기다리던 중에 새로 고쳤으면 그 답은 오지 않는다
    return saved.msgs.filter((m) => m.from !== 'wait');
  } catch {
    return [];
  }
}

function save() {
  try {
    sessionStorage.setItem(CHAT_KEY, JSON.stringify({ date: chatDate, msgs: chat }));
  } catch {
    /* 저장이 막힌 브라우저에서는 이 화면을 여는 동안만 남는다 */
  }
  listeners.forEach((l) => l());
}

/** 화면을 연 채로 자정을 넘겼으면 지난 대화를 비운다 */
function clearIfNewDay() {
  if (chatDate === kstDate()) return;
  chatDate = kstDate();
  chat = [];
  save();
}

function setChat(update: (m: Msg[]) => Msg[]) {
  clearIfNewDay();
  chat = update(chat);
  save();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/**
 * W0~W2 JBOB 채팅 탭 (POST /api/chat, 하루 2번).
 * 서버는 앞 대화를 기억하지 않아서 질문마다 따로 답한다.
 */
const KEYBOARD_KEY = 'azik-keyboard-height'; // 지난번 폰 키보드 높이(px)

export default function AskPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [remaining, setRemaining] = useState(chatRemaining);
  const msgs = useSyncExternalStore(subscribe, () => chat);
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 화면을 열 때, 그리고 켜 둔 채로 자정을 넘긴 뒤 다시 볼 때 날짜가 바뀌었으면 대화와 남은 횟수를 새로 시작한다
  useEffect(() => {
    const check = () => {
      clearIfNewDay();
      setRemaining(chatRemaining());
    };
    check();
    document.addEventListener('visibilitychange', check);
    const timer = window.setInterval(check, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.clearInterval(timer);
    };
  }, []);

  // 대화가 있으면 문서 끝까지 내린다. 입력창이 화면 아래에 붙어 있어서
  // 마지막 말풍선을 화면 끝에 맞추면 입력창에 가린다
  function scrollToEnd() {
    if (!endRef.current) return;
    window.scrollTo({ top: document.documentElement.scrollHeight });
    // 폰에서는 화면을 키보드 위로 줄여 두어서, 대화는 본문 칸 안에서 스크롤된다
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }

  // 폰 키보드가 올라오면 보이는 영역(visualViewport)에 화면을 맞춰서, 입력칸이 키보드 바로 위에 오게 한다.
  // iOS는 키보드가 다 올라온 뒤에야 크기가 바뀌었다고 알려 줘서 입력칸이 늦게 따라온다.
  // 그래서 지난번 키보드 높이를 기억해 두었다가, 입력칸에 커서가 가는 순간 그 높이만큼 미리 줄여 둔다.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement.style;
    let guessed = 0;
    const place = (height: number) => {
      root.setProperty('--vv-top', `${vv.offsetTop}px`);
      root.setProperty('--vv-height', `${height}px`);
      document.documentElement.dataset.keyboard = ''; // 키보드가 홈 표시줄을 가리니 입력칸 아래 홈 표시줄 여백을 뺀다 (styles.css)
    };
    // 키보드가 없으면 다른 화면과 같은 높이(100dvh)를 쓴다. 보이는 영역 높이는 브라우저 툴바·홈 표시줄 때문에
    // 100dvh 와 조금 달라서, 늘 맞추면 채팅 탭으로 넘어올 때 아래 탭이 살짝 올라가 보였다
    const unplace = () => {
      root.removeProperty('--vv-top');
      root.removeProperty('--vv-height');
      delete document.documentElement.dataset.keyboard;
    };
    const keyboardOpen = () => window.innerHeight - vv.height > 120;
    const fit = () => {
      window.clearTimeout(guessed);
      if (keyboardOpen()) {
        place(vv.height);
        localStorage.setItem(KEYBOARD_KEY, String(Math.round(window.innerHeight - vv.height)));
      } else unplace();
      scrollToEnd();
    };
    const guess = () => {
      const keyboard = Number(localStorage.getItem(KEYBOARD_KEY));
      if (!keyboard || keyboardOpen()) return; // 기억이 없거나 키보드가 이미 올라와 있다
      place(window.innerHeight - keyboard);
      scrollToEnd();
      // 키보드가 끝내 안 올라오면(외장 키보드 등) 원래대로 돌린다
      window.clearTimeout(guessed);
      guessed = window.setTimeout(fit, 1000);
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target === inputRef.current) guess();
    };
    const onScroll = () => keyboardOpen() && root.setProperty('--vv-top', `${vv.offsetTop}px`);
    fit();
    if (document.activeElement === inputRef.current || document.activeElement?.getAttribute('aria-hidden') === 'true') guess();
    vv.addEventListener('resize', fit);
    vv.addEventListener('scroll', onScroll);
    document.addEventListener('focusin', onFocus);
    return () => {
      window.clearTimeout(guessed);
      vv.removeEventListener('resize', fit);
      vv.removeEventListener('scroll', onScroll);
      document.removeEventListener('focusin', onFocus);
      unplace();
    };
  }, []);

  // 글이 길어지면 입력칸을 늘린다. 5줄(줄 높이 24px × 5 + 위아래 여백 12px)까지 늘고, 그 뒤로는 칸 안에서 스크롤
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const before = el.style.height;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 24 * 5 + 12)}px`;
    if (el.style.height !== before) scrollToEnd();
  }, [text]);

  const waiting = msgs.at(-1)?.from === 'wait';

  // 홈 입력칸을 눌러 들어왔으면 바로 입력칸에 커서를 두어 키보드 위에 붙인다.
  // 뒤로·앞으로 다시 와도 키보드가 뜨지 않게 표시는 지운다
  const [focusOnOpen] = useState(() => !!(location.state as { focus?: boolean } | null)?.focus);
  // 폰에서 홈 입력칸을 눌러 들어왔으면, 그 칸이 있던 자리에서 이 입력칸 자리로 내려와 붙게 직접 움직인다.
  // (노트북은 브라우저 전환 효과가 하는데, 폰은 키보드가 뜨며 화면 크기가 바뀌어 그 효과가 건너뛰어진다)
  const [from] = useState(() => (location.state as { from?: { x: number; y: number } } | null)?.from);
  const composerRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = composerRef.current;
    if (!from || !el || !window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // 커서가 입력칸으로 가면 아래 탭이 숨고 키보드 높이만큼 화면이 줄어 입력칸 자리가 바뀐다.
    // 그게 끝난 다음 프레임에 자리를 재야 해서, 그때까지는 입력칸을 숨겨 둔다 (엉뚱한 자리에 한 번 보이지 않게)
    el.style.opacity = '0';
    const frame = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.opacity = '';
      el.animate([{ transform: `translate(${from.x - r.left}px, ${from.y - r.top}px)` }, { transform: 'none' }], {
        duration: 320,
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      el.style.opacity = '';
    };
  }, [from]);
  useEffect(() => {
    if (!focusOnOpen) return;
    handOffKeyboard(inputRef.current);
    navigate(location.pathname, { replace: true, state: null });
  }, [focusOnOpen, navigate, location.pathname]);

  useEffect(() => {
    scrollToEnd();
  }, [msgs]);

  function keepRemaining(n: number) {
    setRemaining(n);
    saveChatRemaining(n);
  }

  async function ask(q: string) {
    const message = q.trim();
    if (!message || waiting) return;
    if (remaining <= 0) return setLimit(true);
    setText('');
    setChat((m) => [...m, { from: 'me', text: message }, { from: 'wait', text: t('답을 찾고 있어요') }]);
    const answer = (t: string) => setChat((m) => [...m.slice(0, -1), { from: 'bot', text: t }]);
    try {
      const res = await api.chat(message).catch(async (e) => {
        // 질문이 비정상적으로 몰린 날에는 서버가 봇 확인을 요구한다. 통과증을 받아 같은 질문을 다시 보낸다
        const key = e instanceof ApiError && e.status === 403 && (e.data as { turnstile_site_key?: string } | null)?.turnstile_site_key;
        if (!key) throw e;
        setChat((m) => [...m.slice(0, -1), { from: 'wait', text: t('사람인지 확인하고 있어요') }]);
        return api.chat(message, await botCheck(key));
      });
      answer(res.reply);
      keepRemaining(res.remaining);
      track('chat_ask'); // 질문 내용은 보내지 않는다
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) {
        keepRemaining(0);
        setChat((m) => m.slice(0, -1));
        setLimit(true);
      } else if (e instanceof ApiError && e.status === 503) {
        answer(t('지금은 답을 받지 못했어요. 횟수는 그대로예요. 잠시 뒤 다시 물어봐 주세요.'));
      } else {
        // 서버 문구는 한국어라 다른 언어 화면에서는 우리 문구로 보여준다
        answer(e instanceof Error && lang() === 'ko' ? e.message : t('연결이 안 돼요. 잠시 뒤 다시 물어봐 주세요.'));
      }
    }
  }

  return (
    <div className="screen">
      <TopBar title={t('JBOB 채팅')} meta={t('오늘 {n}번 남음', { n: remaining })} action={<LangPicker />} />
      <div ref={bodyRef} className="screen__body" style={{ display: 'flex', flexDirection: 'column' }}>
        {msgs.length === 0 ? (
          <div className="ask-empty">
            <Jebap ai className="jebap--color jebap--alive ask-empty__jebap" />
            <p className="ask-empty__title">{t('학식, 무엇이든 물어보세요')}</p>
            <p className="ask-empty__sub">{t('오늘은 {n}번까지 물어볼 수 있어요', { n: CHAT_PER_DAY })}</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => t(s)).map((s) => (
                <button key={s} type="button" className="suggestion" onClick={() => ask(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="chat" aria-live="polite">
            {msgs.map((m, i) => (
              <p key={i} className={`bubble bubble--${m.from === 'me' ? 'me' : 'bot'}${m.from === 'wait' ? ' bubble--wait' : ''}`}>
                {m.from === 'bot' ? <Bold text={m.text} /> : m.text}
              </p>
            ))}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* 입력창과 하단 탭을 한 덩어리로 화면 아래에 붙인다 */}
      <div className="ask-dock">
        {/* 대화 전에만: 입력칸 박스 바로 위(박스 바깥)에 AI 앱 연결 안내 */}
        {msgs.length === 0 && (
          <Link to="/claude-guide" className="link-btn ask-dock__guide">
            {t('AI 앱에 연결하면 횟수 제한이 없어요')}
          </Link>
        )}
        <form
          className="bottom-cta"
          onSubmit={(e) => {
            e.preventDefault();
            ask(text);
          }}
        >
          <div ref={composerRef} className="composer">
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={500}
              placeholder={t('메시지 보내기')}
              aria-label={t('질문')}
              // 폰: Enter는 줄바꿈, 보내기는 오른쪽 버튼 (#54)
              enterKeyHint="enter"
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // 노트북·키보드: Enter는 보내기, Shift+Enter는 줄바꿈 (한글 조합 중인 Enter는 무시)
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(pointer: fine)').matches) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button type="submit" aria-label={t('보내기')} disabled={!text.trim() || waiting}>
              <Icon name="send" />
            </button>
          </div>
        </form>
        <TabBar tabs={STUDENT_TABS} action={<LangPicker compact />} />
      </div>

      {limit && (
        <Sheet onClose={() => setLimit(false)}>
          <div>
            <h2 className="sheet__title">{t('오늘 질문 {n}번을 다 썼어요', { n: CHAT_PER_DAY })}</h2>
            <p className="sheet__desc sheet__desc--lg">{t('내일 다시 {n}번 생겨요', { n: CHAT_PER_DAY })}</p>
          </div>
          <div style={{ marginTop: -8 }}>
            <div className="option">
              <Icon name="radioOn" />
              <span className="option__text">
                <span className="option__title">
                  {t('내 AI 앱에 연결하기')} <span className="tag">{t('추천')}</span>
                </span>
                <span className="option__desc">{t('무료로, 횟수 제한 없이 물어볼 수 있어요')}</span>
              </span>
            </div>
            {/* ponytail: 결제 API가 없어서 '질문 10번 더 받기'(W3)는 준비 중으로만 보여준다 */}
            <button type="button" className="option" disabled>
              <span className="option__radio" />
              <span className="option__text">
                <span className="option__title">
                  {t('질문 10번 더 받기')} <span>{t('1,000원')}</span>
                </span>
                <span className="option__desc">{t('결제는 준비 중이에요')}</span>
              </span>
            </button>
          </div>
          <div>
            <button type="button" className="btn btn--primary" onClick={() => navigate('/claude-guide')}>
              {t('연결 방법 보기')}
            </button>
            <button type="button" className="link-btn" style={{ width: '100%', textDecoration: 'none' }} onClick={() => setLimit(false)}>
              {t('닫기')}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

/** 답변 속 **굵게** 표시를 실제 굵은 글씨로 바꾼다 */
function Bold({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={i}>{part.slice(2, -2)}</strong> : part,
  );
}
