self.addEventListener('push', (e) => {
  const d = e.data?.json() || {};
  e.waitUntil(self.registration.showNotification(d.judul || 'Pesanan baru', { body: d.isi, icon: '/icon-192.png', tag: d.id, data: d.id }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = '/dashboard?pesanan=' + encodeURIComponent(e.notification.data || '');
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(([w]) => (w ? w.navigate(url).then((c) => c?.focus()).catch(() => clients.openWindow(url)) : clients.openWindow(url))));
});
