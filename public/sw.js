// 푸시 알림만 띄우는 서비스 워커 (#253). 화면·파일은 캐시하지 않는다 (fetch를 가로채지 않으니 배포하면 바로 새 화면이 나온다).
// 서버(Azik-BE app/push.py)가 FCM으로 보내는 알림은 data 에 title·body·url·tag 가 들어 있다.
// 아이폰 Safari는 푸시를 받으면 꼭 알림을 띄워야 해서, 모양이 이상해도 무엇이든 띄운다.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try {
    const body = e.data ? e.data.json() : {};
    d = body.data || body.notification || body;
  } catch {
    d = { body: e.data ? e.data.text() : '' };
  }
  // 사장님 알림은 서버가 보낸 그 식당 아이콘(/icons/bldg1-192.png 등), 학생 알림은 학생 아이콘.
  // 아이콘은 우리 사이트의 /icons/ 아래 것만 쓴다
  const own = typeof d.icon === 'string' && /^\/icons\/[a-z0-9-]+\.png$/.test(d.icon) ? d.icon : null;
  const icon = own || (String(d.url || '').startsWith('/owner') ? '/icons/faculty-192.png' : '/icons/student-192.png');
  e.waitUntil(
    self.registration.showNotification(d.title || 'JBOB', {
      body: d.body || '',
      tag: d.tag || undefined,
      icon,
      badge: '/icons/student-192.png',
      data: { url: d.url || '/' },
    }),
  );
});

// 알림을 누르면 열려 있는 JBOB 창을 그 화면으로 옮기고, 없으면 새로 연다
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const w of wins) {
        if (w.url.startsWith(self.location.origin) && 'focus' in w) {
          await w.focus();
          return 'navigate' in w ? w.navigate(url) : undefined;
        }
      }
      return self.clients.openWindow(url);
    })(),
  );
});
