self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || self.registration.scope;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (windows) => {
        const match = windows.find((client) =>
          client.url.startsWith(self.registration.scope)
        );
        if (match) {
          await match.focus();
          if ('navigate' in match && event.notification.data?.url) {
            return match.navigate(targetUrl);
          }
          return match;
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
