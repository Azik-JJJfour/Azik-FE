// 봇 확인(Cloudflare Turnstile). 챗봇 질문이 비정상적으로 몰린 날에만 서버가 요구한다 (Azik-BE docs/api-spec.md "봇 확인").
// 그때 처음 스크립트를 불러오므로 평소에는 Cloudflare 를 거치지 않는다.

declare global {
  interface Window {
    turnstile?: {
      render(el: HTMLElement, options: Record<string, unknown>): string;
      remove(widgetId: string): void;
    };
    onTurnstileLoad?: () => void;
  }
}

const FAILED = '사람인지 확인하지 못했어요. 잠시 뒤 다시 물어봐 주세요.';
let loading: Promise<void> | undefined;

function load() {
  return (loading ??= new Promise<void>((resolve, reject) => {
    window.onTurnstileLoad = resolve;
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad';
    s.onerror = () => {
      loading = undefined; // 다음 질문 때 다시 불러 본다
      s.remove();
      reject(new Error(FAILED));
    };
    document.head.append(s);
  }));
}

/**
 * 봇 확인을 거쳐 서버에 보낼 통과증을 받는다. 통과증은 한 번만 쓸 수 있어 질문마다 새로 받는다.
 * 대부분은 아무것도 보이지 않고 지나가고, 의심스러울 때만 화면 가운데에 확인 칸이 뜬다.
 */
export async function botCheck(sitekey: string): Promise<string> {
  await load();
  // 답을 기다리다 다른 탭으로 가도 이어지게, 채팅 화면이 아니라 body 에 붙인다
  const el = document.body.appendChild(document.createElement('div'));
  el.className = 'bot-check';
  let widget: string | undefined;
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error(FAILED));
      widget = window.turnstile!.render(el, {
        sitekey,
        appearance: 'interaction-only',
        callback: resolve,
        'error-callback': fail,
        'timeout-callback': fail,
        'unsupported-callback': fail,
      });
    });
  } finally {
    if (widget) window.turnstile!.remove(widget);
    el.remove();
  }
}
