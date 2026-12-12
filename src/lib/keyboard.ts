/**
 * 다음 화면의 입력칸에 바로 키보드를 띄우기.
 * iOS 사파리는 화면을 바꾼 뒤에 부른 focus() 로는 키보드를 띄우지 않는다. 그래서 누르는 순간(사용자 동작 안에서)
 * 보이지 않는 입력칸에 먼저 커서를 두어 키보드를 띄우고, 다음 화면이 뜨면 진짜 입력칸으로 커서를 넘긴다.
 */
let primer: HTMLInputElement | null = null;

/** 누르는 순간 부른다 */
export function primeKeyboard() {
  primer?.remove();
  primer = document.createElement('input');
  primer.setAttribute('aria-hidden', 'true');
  primer.tabIndex = -1;
  // 16px 보다 작으면 iOS가 화면을 확대한다
  primer.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;pointer-events:none;';
  document.body.append(primer);
  primer.focus({ preventScroll: true });
}

/** 다음 화면이 뜨면 진짜 입력칸으로 커서를 넘긴다 */
export function handOffKeyboard(target: HTMLElement | null) {
  target?.focus({ preventScroll: true });
  primer?.remove();
  primer = null;
}
