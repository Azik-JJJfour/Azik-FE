import type { CafeteriaId } from '../api/types';

/** 식당 id(백엔드 seed)별 홈 화면 아이콘 이름: public/icons/{이름}-180.png, public/owner-{이름}.webmanifest */
const OWNER_ICONS: Record<CafeteriaId, string> = { 1: 'faculty', 2: 'bldg6', 3: 'bldg1' };

/**
 * 식당 화면에서 '홈 화면에 추가'하면 학생용 대신 그 식당 아이콘·이름이 붙게 index.html 의 값을 바꿔 둔다.
 * 폰은 추가하는 순간의 아이콘을 복사해 두므로, 나중에 그림을 바꿔도 이미 추가한 바로가기는 그대로다.
 * 돌려준 함수를 부르면 학생용으로 되돌린다 (useEffect 의 정리 함수로 쓴다)
 */
export function setOwnerHomeIcon(cafeteria: { id: CafeteriaId; name: string }): () => void {
  const icon = OWNER_ICONS[cafeteria.id];
  if (!icon) return () => {};
  const undo = [
    swap('link[rel="manifest"]', 'href', `/owner-${icon}.webmanifest`),
    swap('link[rel="apple-touch-icon"]', 'href', `/icons/${icon}-180.png`),
    swap('meta[name="apple-mobile-web-app-title"]', 'content', `JBOB ${cafeteria.name}`),
  ];
  return () => undo.forEach((f) => f());
}

function swap(selector: string, attr: string, value: string): () => void {
  const el = document.head.querySelector(selector);
  const before = el?.getAttribute(attr);
  if (!el || before == null) return () => {};
  el.setAttribute(attr, value);
  return () => el.setAttribute(attr, before);
}
