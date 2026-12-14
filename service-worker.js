const CACHE_NAME = 'installment-manager-v2.0.0';
const CACHE_ASSETS = '/installment-manager/';

const URLS_TO_CACHE = [
    CACHE_ASSETS,
    CACHE_ASSETS + 'index.html',
    CACHE_ASSETS + 'style.css',
    CACHE_ASSETS + 'app.js',
    CACHE_ASSETS + 'manifest.json',
];

// Install Event
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(URLS_TO_CACHE).catch(error => {
                console.log('Cache addAll error:', error);
                return cache.addAll(URLS_TO_CACHE.filter(url => !url.includes('.js')));
            });
        })
    );
    self.skipWaiting();
});

// Activate Event
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch Event
self.addEventListener('fetch', event => {
    const { request } = event;
    
    // برای درخواست‌های GET
    if (request.method !== 'GET') {
        return;
    }
    
    // برای API های خارجی
    if (request.url.includes('api.') || request.url.includes('cdn.')) {
        event.respondWith(
            fetch(request)
                .then(response => {
                    if (!response || response.status !== 200 || response.type !== 'basic') {
                        return response;
                    }
                    const responseToCache = response.clone();
                    caches.open(CACHE_NAME).then(cache => {
                        cache.put(request, responseToCache);
                    });
                    return response;
                })
                .catch(() => {
                    return caches.match(request).then(response => {
                        return response || new Response('آفلاین هستید', {
                            status: 503,
                            statusText: 'Service Unavailable',
                            headers: new Headers({
                                'Content-Type': 'text/plain; charset=utf-8'
                            })
                        });
                    });
                })
        );
        return;
    }
    
    // برای فایل‌های محلی
    event.respondWith(
        caches.match(request).then(response => {
            return response || fetch(request).then(response => {
                if (!response || response.status !== 200 || response.type !== 'basic') {
                    return response;
                }
                const responseToCache = response.clone();
                caches.open(CACHE_NAME).then(cache => {
                    cache.put(request, responseToCache);
                });
                return response;
            }).catch(() => {
                // برای صفحات HTML
                if (request.destination === 'document') {
                    return caches.match(CACHE_ASSETS + 'index.html');
                }
                return new Response('فایل پیدا نشد', {
                    status: 404,
                    statusText: 'Not Found'
                });
            });
        })
    );
});

// Background Sync
self.addEventListener('sync', event => {
    if (event.tag === 'sync-backup') {
        event.waitUntil(
            self.clients.matchAll().then(clients => {
                clients.forEach(client => {
                    client.postMessage({
                        type: 'SYNC_BACKUP',
                        timestamp: new Date().toISOString()
                    });
                });
            })
        );
    }
});

// Push Notification
self.addEventListener('push', event => {
    if (!event.data) return;
    
    const data = event.data.json();
    const options = {
        body: data.body,
        icon: CACHE_ASSETS + 'icon-192.png',
        badge: CACHE_ASSETS + 'icon-192.png',
        tag: data.tag || 'notification',
        requireInteraction: data.requireInteraction || false
    };
    
    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// Notification Click
self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then(clientList => {
            for (let client of clientList) {
                if (client.url === CACHE_ASSETS && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow(CACHE_ASSETS);
            }
        })
    );
});

// Message Event
self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
