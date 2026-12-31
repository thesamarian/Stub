self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const scope = self.registration.scope;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      const match = windows.find((client) => client.url.startsWith(scope));
      if (match) {
        try {
          await match.focus();
          return;
        } catch (error) {
          console.warn('Stub: could not focus, opening instead.', error);
        }
      }
      await self.clients.openWindow(scope);
    })()
  );
});