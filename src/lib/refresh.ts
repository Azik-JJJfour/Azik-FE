const EVERY_MS = 60_000;

/**
 * 화면을 켜 둔 동안 최신 정보를 유지한다: 화면으로 돌아오면 onReturn, 보고 있는 동안 1분마다 onTick.
 * 돌려준 함수를 부르면 멈춘다 (useEffect 의 정리 함수로 쓴다).
 */
export function keepFresh(onReturn: () => void, onTick: () => void = onReturn): () => void {
  const visible = () => document.visibilityState === 'visible';
  const back = () => visible() && onReturn();
  const timer = setInterval(() => visible() && onTick(), EVERY_MS);
  document.addEventListener('visibilitychange', back);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', back);
  };
}
