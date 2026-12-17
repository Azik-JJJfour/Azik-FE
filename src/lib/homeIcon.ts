/** 식당 이름별 홈 화면 아이콘 이름: public/icons/{이름}-180.png, public/owner-{이름}.webmanifest */
const OWNER_ICONS: Record<string, string> = { 교수회관: 'faculty', '6호관': 'bldg6', '1호관': 'bldg1', 백두관: 'baekdu' };

/**
 * 식당 화면에서 '홈 화면에 추가'하면 학생용 대신 그 식당 아이콘·이름이 붙게 index.html 의 값을 바꿔 둔다.
 * startUrl 을 주면 바로가기가 /owner 가 아니라 그 주소(식당 로그인 링크)로 열리게 한다. 로그인 링크 화면과,
 * 아이폰의 식당 화면에서 쓴다 (아이폰 홈 화면 앱은 Safari 와 로그인 정보를 따로 둬서, /owner 로 열리면 들어갈 길이 없다).
 * 정해진 파일로는 식당마다 다른 링크를 담을 수 없어서 manifest 를 data: 주소로 만든다 (index.html 도 같은 방식).
 * 폰은 추가하는 순간의 아이콘을 복사해 두므로, 나중에 그림을 바꿔도 이미 추가한 바로가기는 그대로다.
 * 돌려준 함수를 부르면 원래대로 되돌린다 (useEffect 의 정리 함수로 쓴다)
 */
export function setOwnerHomeIcon(name: string, { startUrl }: { startUrl?: string } = {}): () => void {
  const icon = OWNER_ICONS[name];
  if (!icon) return () => {};
  const undo = [
    swap('link[rel="manifest"]', 'href', startUrl ? linkManifest(name, icon, startUrl) : `/owner-${icon}.webmanifest`),
    swap('link[rel="apple-touch-icon"]', 'href', `/icons/${icon}-180.png`),
    swap('meta[name="apple-mobile-web-app-title"]', 'content', `JBOB ${name}`),
  ];
  return () => undo.forEach((f) => f());
}

/** public/owner-{icon}.webmanifest 와 같고 start_url 만 startUrl 인 manifest (data: 주소라 주소는 모두 절대 주소로) */
function linkManifest(name: string, icon: string, startUrl: string): string {
  const o = location.origin;
  const manifest = {
    name: `JBOB ${name}`,
    short_name: `JBOB ${name}`,
    start_url: o + startUrl,
    scope: `${o}/owner`,
    display: 'standalone',
    theme_color: '#15803d',
    background_color: '#ffffff',
    icons: [192, 512].map((size) => ({ src: `${o}/icons/${icon}-${size}.png`, sizes: `${size}x${size}`, type: 'image/png' })),
  };
  return `data:application/manifest+json,${encodeURIComponent(JSON.stringify(manifest))}`;
}

function swap(selector: string, attr: string, value: string): () => void {
  const el = document.head.querySelector(selector);
  const before = el?.getAttribute(attr);
  if (!el || before == null) return () => {};
  el.setAttribute(attr, value);
  return () => el.setAttribute(attr, before);
}
