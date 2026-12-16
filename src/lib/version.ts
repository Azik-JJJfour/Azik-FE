// 새 버전이 배포됐는지 보고, 그렇다면 화면을 다시 불러온다.
// 홈 화면에 추가한 앱은 새로고침 버튼이 없고 당겨서 새로고침은 데이터만 다시 받아서, 이게 없으면 앱을 완전히 닫았다 열어야 새 화면이 나온다.
// 배포할 때마다 코드 파일 이름(/assets/index-해시.js)이 바뀌므로, 사이트 첫 페이지가 가리키는 파일과 지금 돌고 있는 파일을 비교한다.

/** 지금 돌고 있는 코드 파일. 개발 서버(vite)는 /assets/ 파일이 없어서 null → 확인하지 않는다 */
function runningScript(): string | null {
  const s = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/"]');
  return s ? new URL(s.src).pathname : null;
}

/** 사이트에 지금과 다른 코드가 올라가 있으면 true. 확인하지 못하면(오프라인 등) false */
async function newVersionOut(): Promise<boolean> {
  const mine = runningScript();
  if (!mine) return false;
  try {
    const res = await fetch('/', { cache: 'no-store' });
    if (!res.ok) return false;
    return !(await res.text()).includes(mine);
  } catch {
    return false;
  }
}

/** 새 버전이면 다시 불러오고 true (당겨서 새로고침에서 부른다) */
export async function reloadIfNewVersion(): Promise<boolean> {
  if (!(await newVersionOut())) return false;
  location.reload();
  return true;
}

/** 입력칸에 쓰던 글이 있으면 다시 불러오지 않는다 (채팅·건의를 쓰다 다른 앱에 다녀와도 글이 지워지지 않게) */
const typing = () => [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')].some((el) => el.value.trim());

/** 앱으로 돌아올 때마다 새 버전인지 본다 (App 에서 한 번 건다). 너무 자주 묻지 않게 1분에 한 번만 */
export function reloadOnReturn(): () => void {
  let last = 0;
  const onShow = () => {
    if (document.visibilityState !== 'visible' || Date.now() - last < 60_000) return;
    last = Date.now();
    void newVersionOut().then((fresh) => fresh && !typing() && location.reload());
  };
  document.addEventListener('visibilitychange', onShow);
  return () => document.removeEventListener('visibilitychange', onShow);
}
