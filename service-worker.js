const CACHE_NAME = 'installment-manager-v1';
const BASE_URL = '/installment-manager/';
const urlsToCache = [
  BASE_URL,
  BASE_URL + 'index.html',
  BASE_URL + 'style.css',
  BASE_URL + 'app.js',
  BASE_URL + 'manifest.json',
  BASE_URL + 'icon-192.png',
  BASE_URL + 'icon-512.png',
  'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/index.min.js'
];

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Cache opened');
        return cache.addAll(urlsToCache);
      })
      .catch((error) => {
        console.error('Cache install error:', error);
      })
  );
  self.skipWaiting();
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event - Network first, then cache
self.addEventListener('fetch', (event) => {
  // Skip cross-origin requests
  if (!event.request.url.startsWith('http')) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Check if we received a valid response
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }

        // Clone the response
        const responseToCache = response.clone();

        caches.open(CACHE_NAME)
          .then((cache) => {
            cache.put(event.request, responseToCache);
          });

        return response;
      })
      .catch(() => {
        // Network request failed, try cache
        return caches.match(event.request)
          .then((response) => {
            if (response) {
              return response;
            }

            // Return offline page or placeholder
            if (event.request.destination === 'document') {
              return caches.match(BASE_URL + 'index.html');
            }
          })
          .catch((error) => {
            console.error('Cache match error:', error);
          });
      })
  );
});

// Background Sync for Backup (optional)
self.addEventListener('sync', (event) => {
  if (event.tag === 'backup-sync') {
    event.waitUntil(
      // This would handle periodic backup sync
      Promise.resolve()
    );
  }
});

// Push Notifications (optional)
self.addEventListener('push', (event) => {
  if (event.data) {
    const options = {
      body: event.data.text(),
      icon: BASE_URL + 'icon-192.png',
      badge: BASE_URL + 'icon-192.png',
      vibrate: [100, 50, 100],
      tag: 'installment-notification',
      requireInteraction: false
    };

    event.waitUntil(
      self.registration.showNotification('مدیریت مالی', options)
    );
  }
});

// Notification Click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (let i = 0; i < clientList.length; i++) {
          const client = clientList[i];
          if (client.url === BASE_URL && 'focus' in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(BASE_URL);
        }
      })
  );
});

console.log('Service Worker loaded for Installment Manager');
