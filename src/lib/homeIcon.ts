/** 식당 이름별 홈 화면 아이콘 이름: public/icons/{이름}-180.png, public/owner-{이름}.webmanifest */
const OWNER_ICONS: Record<string, string> = { 교수회관: 'faculty', '6호관': 'bldg6', '1호관': 'bldg1', 백두관: 'baekdu' };

/**
 * 식당 화면에서 '홈 화면에 추가'하면 학생용 대신 그 식당 아이콘·이름이 붙게 index.html 의 값을 바꿔 둔다.
 * 로그인 링크 화면(keepUrl)에서는 manifest 를 떼어, 바로가기가 /owner 가 아니라 그 로그인 링크로 열리게 한다
 * (아이폰 홈 화면 앱은 Safari 와 로그인 정보를 따로 둬서, /owner 로 열리면 들어갈 길이 없다).
 * 폰은 추가하는 순간의 아이콘을 복사해 두므로, 나중에 그림을 바꿔도 이미 추가한 바로가기는 그대로다.
 * 돌려준 함수를 부르면 학생용으로 되돌린다 (useEffect 의 정리 함수로 쓴다)
 */
export function setOwnerHomeIcon(name: string, { keepUrl = false } = {}): () => void {
  const icon = OWNER_ICONS[name];
  if (!icon) return () => {};
  const undo = [
    keepUrl ? detach('link[rel="manifest"]') : swap('link[rel="manifest"]', 'href', `/owner-${icon}.webmanifest`),
    swap('link[rel="apple-touch-icon"]', 'href', `/icons/${icon}-180.png`),
    swap('meta[name="apple-mobile-web-app-title"]', 'content', `JBOB ${name}`),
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

function detach(selector: string): () => void {
  const el = document.head.querySelector(selector);
  if (!el) return () => {};
  el.remove();
  return () => document.head.append(el);
}
