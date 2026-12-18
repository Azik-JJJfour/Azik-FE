// 팀원 폰·컴퓨터에서 들어온 방문은 방문 통계(GA)와 히트맵(Clarity)에 남기지 않는다.
// 그 브라우저에서 한 번 https://www.jbob.site/?notrack=1 로 열면 표시가 남아서 그 뒤로 계속 빠진다. ?notrack=0 으로 열면 다시 센다.
// GA 관리 권한이 없어도 되고, 휴대폰처럼 IP가 자주 바뀌어도 된다.
// 아이폰 홈 화면 앱은 Safari와 저장 공간이 따로라서 Safari에서 켜도 홈 화면 앱에는 적용되지 않는다
const KEY = 'jbob-notrack';

export function isInternal(): boolean {
  try {
    const v = new URLSearchParams(location.search).get('notrack');
    if (v === '1') localStorage.setItem(KEY, '1');
    if (v === '0') localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
