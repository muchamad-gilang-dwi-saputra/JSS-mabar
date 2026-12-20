self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'JSS Mabar', body: event.data.text() };
  }

  const title = payload.title || 'JSS Mabar';
  const options = {
    body: payload.body || 'Ada pembaruan jadwal atau giliran main.',
    icon: '/logo-jss-background.png',
    badge: '/logo-jss-background.png',
    tag: payload.tag || 'jss-mabar-notif',
    renotify: true,
    vibrate: [200, 100, 200],
    data: {
      url: payload.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
