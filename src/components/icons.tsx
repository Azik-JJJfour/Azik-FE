// 피그마에서 내보낸 아이콘(src/assets/icons). SVG 파일은 그대로 두고, CSS mask 로 글자색(currentColor)을 입힌다.
import back from '../assets/icons/back.svg';
import bowlRice from '../assets/icons/bowl-rice.svg';
import camera from '../assets/icons/camera.svg';
import check from '../assets/icons/check.svg';
import checkCircle from '../assets/icons/check-circle.svg';
import megaphone from '../assets/icons/megaphone.svg';
import chevron from '../assets/icons/chevron.svg';
import close from '../assets/icons/close.svg';
import edit from '../assets/icons/edit.svg';
import message from '../assets/icons/message.svg';
import messageLg from '../assets/icons/message-lg.svg';
import more from '../assets/icons/more.svg';
import plus from '../assets/icons/plus.svg';
import radioOn from '../assets/icons/radio-on.svg';
import remove from '../assets/icons/remove.svg';
import send from '../assets/icons/send.svg';
import tabFeedback from '../assets/icons/tab-feedback.svg';
import tabHome from '../assets/icons/tab-home.svg';
import tabLink from '../assets/icons/tab-link.svg';
import tabMenu from '../assets/icons/tab-menu.svg';
import tabNotice from '../assets/icons/tab-notice.svg';
import tabSoldout from '../assets/icons/tab-soldout.svg';
import tabWeek from '../assets/icons/tab-week.svg';
import thumbsDown from '../assets/icons/thumbs-down.svg';
import thumbsDownSm from '../assets/icons/thumbs-down-sm.svg';
import thumbsUp from '../assets/icons/thumbs-up.svg';
import thumbsUpSm from '../assets/icons/thumbs-up-sm.svg';

/** 이름 → [파일, 피그마 원래 크기(px)] */
const ICONS = {
  back: [back, 22],
  camera: [camera, 28],
  check: [check, 18],
  checkCircle: [checkCircle, 56],
  chevron: [chevron, 16],
  close: [close, 22],
  edit: [edit, 18],
  message: [message, 20],
  messageLg: [messageLg, 24],
  more: [more, 24],
  plus: [plus, 18],
  radioOn: [radioOn, 22],
  remove: [remove, 14],
  send: [send, 18],
  tabFeedback: [tabFeedback, 22],
  tabHome: [tabHome, 22],
  tabLink: [tabLink, 22],
  tabMenu: [tabMenu, 22],
  tabNotice: [tabNotice, 22],
  megaphone: [megaphone, 16], // 공지·안내 (꽉 찬 확성기)
  bowlRice: [bowlRice, 24], // 운영 중이 아닌 식당 카드 덮개
  tabSoldout: [tabSoldout, 22],
  tabWeek: [tabWeek, 22],
  thumbsDown: [thumbsDown, 18],
  thumbsDownSm: [thumbsDownSm, 14],
  thumbsUp: [thumbsUp, 18],
  thumbsUpSm: [thumbsUpSm, 14],
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name }: { name: IconName }) {
  const [src, size] = ICONS[name];
  return (
    <span
      className="icon"
      aria-hidden="true"
      style={{ width: size, height: size, maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }}
    />
  );
}
