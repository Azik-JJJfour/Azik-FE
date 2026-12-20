import { api } from '../api/client';
import { isIos, isStandalone } from '../owner/a2hs';

/**
 * Firebase 푸시 알림 받기 (#253). 서버(Azik-BE app/push.py)가 보내고, public/sw.js 가 알림을 띄운다.
 * Firebase 코드는 알림을 켤 때만 불러온다 (처음 화면이 무거워지지 않게).
 * 학생은 알림 받을 식당 목록, 식당 화면은 켜짐 여부를 이 기기에 적어 두고, 열 때마다 토큰을 서버에 다시 알린다 (토큰은 가끔 바뀐다).
 */
const env = import.meta.env;
const CONFIG = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};
const VAPID_KEY = env.VITE_FIREBASE_VAPID_KEY as string | undefined;
export const PUSH_CONFIGURED = Object.values(CONFIG).every(Boolean) && !!VAPID_KEY;

const STUDENT_KEY = 'jbob-push-cafeterias';
const OWNER_KEY = 'jbob-owner-push';
// 처음 열 때 '알림 켜기'를 한 번 물었다는 표시 (#285). 켜거나 '다음에'를 누른 뒤에는 다시 묻지 않는다 (직접 끈 사람에게 다시 켜지 않게)
const ASKED_KEY = { student: 'jbob-push-asked', owner: 'jbob-owner-push-asked' };

/**
 * 이 기기에서 알림을 켤 수 있는지.
 * off: 설정이 없거나 브라우저가 못 받음 · install: 아이폰인데 홈 화면 앱이 아님 · denied: 알림을 막아 둠 · ok
 */
export type PushAvailability = 'off' | 'install' | 'denied' | 'ok';
export function pushAvailability(): PushAvailability {
  if (!PUSH_CONFIGURED) return 'off';
  // 아이폰은 홈 화면에 추가한 앱에서만 알림을 받는다 (Safari 탭에는 PushManager 가 없다)
  if (isIos() && !isStandalone()) return 'install';
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) return 'off';
  if (Notification.permission === 'denied') return 'denied';
  return 'ok';
}

/** 알림 권한을 묻고 이 기기의 FCM 토큰을 받는다. 거절하면 문구를 담은 Error */
async function token(ask: boolean): Promise<string> {
  if (Notification.permission !== 'granted') {
    if (!ask || (await Notification.requestPermission()) !== 'granted') throw new Error('알림을 허용해야 받을 수 있어요');
  }
  const reg = await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
  const [{ getApps, initializeApp }, { getMessaging, getToken }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
  const app = getApps()[0] ?? initializeApp(CONFIG);
  return getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
}

// ---- 학생 ----

export const studentPush = (): number[] => {
  try {
    return JSON.parse(localStorage.getItem(STUDENT_KEY) ?? '[]');
  } catch {
    return [];
  }
};

/** 알림 받을 식당을 정한다. 빈 목록이면 끈다. 처음 켤 때 알림 권한을 묻는다 */
export async function setStudentPush(ids: number[]) {
  const t = await token(ids.length > 0);
  await api.subscribePush(t, ids);
  if (ids.length) localStorage.setItem(STUDENT_KEY, JSON.stringify(ids));
  else localStorage.removeItem(STUDENT_KEY);
}

// ---- 식당 ----

export const ownerPushOn = () => localStorage.getItem(OWNER_KEY) === '1';

export async function setOwnerPush(on: boolean) {
  const t = await token(on);
  await api.setOwnerPush(t, on);
  if (on) localStorage.setItem(OWNER_KEY, '1');
  else localStorage.removeItem(OWNER_KEY);
}

// ---- 처음 열 때 알림 켜기 (#285) ----
// 알림은 모든 식당을 켜 둔 상태가 기본이다. 다만 브라우저는 사람이 한 번 눌러야 알림 권한을 주므로 처음 열 때 한 번 묻는다

type Who = keyof typeof ASKED_KEY;
const isOn = (who: Who) => (who === 'owner' ? ownerPushOn() : studentPush().length > 0);

/** 처음 열 때 알림 켜기를 물을지: 이 기기에서 받을 수 있고, 아직 안 켰고, 전에 묻지 않았을 때 */
export function shouldAskPush(who: Who): boolean {
  try {
    return pushAvailability() === 'ok' && !isOn(who) && !localStorage.getItem(ASKED_KEY[who]);
  } catch {
    return false;
  }
}

export function markPushAsked(who: Who) {
  try {
    localStorage.setItem(ASKED_KEY[who], '1');
  } catch {
    /* 저장 못 하면 다음에 다시 묻는다 */
  }
}

/** 이미 알림을 허용한 기기인지 (그러면 묻지 않고 바로 켠다) */
export const pushGranted = () => 'Notification' in window && Notification.permission === 'granted';

/** 앱을 열 때 켜 둔 알림의 토큰을 서버에 다시 알린다. 권한을 묻지 않고, 실패해도 조용히 넘어간다 */
export function refreshPush(owner: boolean) {
  if (pushAvailability() !== 'ok' || Notification.permission !== 'granted') return;
  if (owner ? !ownerPushOn() : !studentPush().length) return;
  (owner ? setOwnerPush(true) : setStudentPush(studentPush())).catch(() => {});
}
