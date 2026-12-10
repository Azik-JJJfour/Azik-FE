// MCP Apps 카드 (Claude 대화 속 JBOB 카드). 피그마 JBOB 'MCP Apps' 페이지 M1~M5, D1~D3.
// 호스트(Claude)가 Azik-MCP 도구를 부르면 그 결과를 받아 그린다. 연결 규약은 @modelcontextprotocol/ext-apps 가 맡는다.
import { applyDocumentTheme, applyHostStyleVariables, type App as McpApp, type McpUiHostContext } from '@modelcontextprotocol/ext-apps';
import { useApp } from '@modelcontextprotocol/ext-apps/react';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './app.css';
import type { Current, FeedbackInput, Menus, Receipt, ToolError } from './types';
import { CurrentView, MenuView, ReceiptView } from './views';

type CallResult = Awaited<ReturnType<McpApp['callServerTool']>>;

/** Claude 의 라이트/다크 테마와 색 변수를 카드에 입힌다 (app.css 의 [data-theme] 참고) */
function applyHost(ctx: Partial<McpUiHostContext> | undefined) {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
}

type View =
  | { kind: 'loading'; text: string }
  | { kind: 'error'; text: string }
  | { kind: 'current'; data: Current }
  | { kind: 'menu'; data: Menus; back?: View }
  | { kind: 'receipt'; data: Receipt };

/** 도구 응답 → 화면. structuredContent 가 없으면 글(JSON)을 읽는다 */
function toView(res: CallResult, back?: View): View {
  let body: unknown = res.structuredContent;
  if (!body) {
    const text = res.content?.find((c) => c.type === 'text');
    try {
      body = text && 'text' in text ? JSON.parse(text.text) : null;
    } catch {
      body = null;
    }
  }
  const b = body as Partial<Current & Menus & Receipt & ToolError> | null;
  if (res.isError || b?.error) return { kind: 'error', text: b?.error?.message ?? '식당 정보를 가져오지 못했어요.' };
  if (b?.cafeterias) return { kind: 'current', data: b as Current };
  if (b?.days) return { kind: 'menu', data: b as Menus, back };
  if (b?.receipt_id != null) return { kind: 'receipt', data: b as Receipt };
  return { kind: 'error', text: '알 수 없는 응답이에요.' };
}

function Card() {
  const [view, setView] = useState<View>({ kind: 'loading', text: 'JBOB에서 가져오는 중이에요' });
  const [input, setInput] = useState<FeedbackInput>({});

  const { app, error, isConnected } = useApp({
    appInfo: { name: 'JBOB', version: '1.0.0' },
    capabilities: {},
    // SDK 자동 크기 알림은 폭을 올림(ceil)해서 보내 Claude 칸보다 1px 넓어지고 오른쪽 모서리가 잘린다.
    // 그래서 높이만 직접 알린다 (폭은 Claude 가 정한 칸 폭을 그대로 쓴다)
    autoResize: false,
    onAppCreated: (a) => {
      a.ontoolinput = (p) => setInput((p.arguments ?? {}) as FeedbackInput);
      a.ontoolresult = (res) => setView(toView(res));
      a.ontoolcancelled = () => setView({ kind: 'error', text: '요청이 취소됐어요.' });
      a.onhostcontextchanged = (ctx) => applyHost(ctx);
    },
  });

  // 처음 연결됐을 때의 테마
  useEffect(() => applyHost(app?.getHostContext()), [app, isConnected]);

  // 내용 높이가 바뀔 때마다 높이만 알린다
  useEffect(() => {
    if (!app || !isConnected) return;
    let last = 0;
    const report = () => {
      const height = Math.ceil(document.documentElement.getBoundingClientRect().height);
      if (height !== last) app.sendSizeChanged({ height: (last = height) });
    };
    const ro = new ResizeObserver(report);
    ro.observe(document.body);
    report();
    return () => ro.disconnect();
  }, [app, isConnected]);

  /** 카드 안에서 도구를 한 번 더 불러 화면을 바꾼다 (식당 목록 → 메뉴, 메뉴 → 이번 주) */
  async function call(name: string, args: Record<string, unknown>) {
    if (!app) return;
    const back = view;
    setView({ kind: 'loading', text: '메뉴를 가져오는 중이에요' });
    try {
      setView(toView(await app.callServerTool({ name, arguments: args }), back));
    } catch {
      setView({ kind: 'error', text: '메뉴를 가져오지 못했어요. 잠시 뒤 다시 눌러 주세요.' });
    }
  }

  return (
    <div className="app">
      {/* 카드 틀(앱 이름·확대 버튼)은 Claude 가 그려 주므로 카드는 내용만 그린다 */}
      <main className="app__body">
        {view.kind === 'menu' && view.back && (
          <button type="button" className="back" onClick={() => setView(view.back!)}>
            ← 이전으로
          </button>
        )}
        {error && <p className="empty">JBOB 카드를 열지 못했어요.</p>}
        {!error && view.kind === 'loading' && <p className="empty">{view.text}</p>}
        {view.kind === 'error' && <p className="empty">{view.text}</p>}
        {view.kind === 'current' && <CurrentView data={view.data} onOpen={(code) => call('get_menu', { cafeteria_id: code })} />}
        {view.kind === 'menu' && (
          <MenuView data={view.data} onWeek={(code, date) => call('get_menu', { cafeteria_id: code, date, range: 'week' })} />
        )}
        {view.kind === 'receipt' && <ReceiptView data={view.data} input={input} />}
      </main>
    </div>
  );
}

// StrictMode 는 쓰지 않는다: 개발 중 두 번 연결되면 호스트와의 초기화가 꼬인다
createRoot(document.getElementById('root')!).render(<Card />);
