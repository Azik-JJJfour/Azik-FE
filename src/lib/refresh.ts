import { useEffect, useRef } from 'react';

const EVERY_MS = 60_000;

/** 당겨서 새로고침 (components/PullToRefresh): 지금 화면들이 걸어 둔 다시 불러오기 */
const pulls = new Set<() => unknown>();

/** 당겨서 새로고침에 fn 을 건다. 돌려준 함수를 부르면 뗀다 */
export function onPull(fn: () => unknown): () => void {
  pulls.add(fn);
  return () => {
    pulls.delete(fn);
  };
}

/** 이 화면에 있는 동안 당겨서 새로고침에 fn 을 건다 (사장님 화면처럼 새로 불러온 뒤 알림을 띄울 때). keepFresh 를 쓰는 화면은 이미 걸려 있다 */
export function usePullRefresh(fn: () => unknown) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => onPull(() => latest.current()), []);
}

/** 걸려 있는 다시 불러오기를 모두 부르고 끝날 때까지 기다린다 (하나가 실패해도 나머지는 기다린다) */
export const pullAll = () => Promise.allSettled([...pulls].map(async (fn) => fn()));

/**
 * 화면을 켜 둔 동안 최신 정보를 유지한다: 화면으로 돌아오면 onReturn, 보고 있는 동안 1분마다 onTick.
 * 당겨서 새로고침해도 onReturn 을 부른다. 돌려준 함수를 부르면 멈춘다 (useEffect 의 정리 함수로 쓴다).
 */
export function keepFresh(onReturn: () => unknown, onTick: () => unknown = onReturn): () => void {
  const visible = () => document.visibilityState === 'visible';
  const back = () => visible() && onReturn();
  const timer = setInterval(() => visible() && onTick(), EVERY_MS);
  document.addEventListener('visibilitychange', back);
  const stopPull = onPull(onReturn);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', back);
    stopPull();
  };
}
