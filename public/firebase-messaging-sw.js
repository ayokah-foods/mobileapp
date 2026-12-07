importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.13.2/firebase-messaging-compat.js",
);

const config = new URL(self.location.href).searchParams;
self.firebase.initializeApp({
  apiKey: config.get("apiKey"),
  authDomain: config.get("authDomain"),
  projectId: config.get("projectId"),
  messagingSenderId: config.get("messagingSenderId"),
  appId: config.get("appId"),
});

self.firebase.messaging().onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  self.registration.showNotification(notification.title || "Àyòkáh", {
    body: notification.body || "",
    icon: "/android-chrome-192x192.png",
    image: notification.image,
    data: payload.data || {},
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = new URL(
    event.notification.data?.type === "service_chat"
      ? "/chat"
      : event.notification.data?.url || "/",
    self.location.origin,
  );
  const safeUrl =
    targetUrl.origin === self.location.origin ? targetUrl.href : "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      (clients) => {
        const client = clients.find((item) => "focus" in item);
        if (client) {
          client.navigate(safeUrl);
          return client.focus();
        }
        return self.clients.openWindow(safeUrl);
      },
    ),
  );
});
