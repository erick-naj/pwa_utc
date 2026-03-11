const CACHE_NAME = 'tasksync-v4';
const urlsToCache = [
    '/',
    '/static/index.html',
    '/static/styles.css',
    '/static/app.js',
    '/static/manifest.json',
    '/static/icons/icon-192.png',
    '/static/icons/icon-512.png'
];

// Instalación del Service Worker
self.addEventListener('install', (event) => {
    console.log('Service Worker: Instalando...');
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: Cache abierto');
                return cache.addAll(urlsToCache);
            })
            .then(() => self.skipWaiting())
    );
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activando...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('Service Worker: Eliminando cache antiguo', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// Estrategia de cache: Network First, fallback to Cache
self.addEventListener('fetch', (event) => {
    // Solo cachear GET requests
    if (event.request.method !== 'GET') {
        return;
    }
    
    // Para requests de API, siempre intentar red primero
    if (event.request.url.includes('/api/')) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    // Clonar la respuesta porque solo se puede usar una vez
                    const responseClone = response.clone();
                    
                    // Guardar en cache si la respuesta es válida
                    if (response.status === 200) {
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseClone);
                        });
                    }
                    
                    return response;
                })
                .catch(() => {
                    // Si falla la red, intentar obtener de cache
                    return caches.match(event.request);
                })
        );
    } else {
        // Para recursos estáticos: Cache First, fallback to Network
        event.respondWith(
            caches.match(event.request)
                .then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    
                    return fetch(event.request).then((response) => {
                        // No cachear respuestas inválidas
                        if (!response || response.status !== 200 || response.type === 'error') {
                            return response;
                        }
                        
                        const responseClone = response.clone();
                        
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(event.request, responseClone);
                        });
                        
                        return response;
                    });
                })
        );
    }
});

// Background Sync para sincronización en segundo plano
self.addEventListener('sync', (event) => {
    console.log('Service Worker: Sync event', event.tag);
    
    if (event.tag === 'sync-tasks') {
        event.waitUntil(syncTasks());
    }
});

// Función para sincronizar tareas
async function syncTasks() {
    try {
        // Abrir IndexedDB
        const db = await openDB();
        const tasks = await getUnsyncedTasks(db);
        
        if (tasks.length > 0) {
            // Intentar sincronizar con el servidor
            const response = await fetch('/api/tasks/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tasks })
            });
            
            if (response.ok) {
                console.log('Service Worker: Tareas sincronizadas');
                
                // Mostrar notificación de éxito
                self.registration.showNotification('TaskSync', {
                    body: `${tasks.length} tarea(s) sincronizada(s) correctamente`,
                    icon: '/static/icons/icon-192.png',
                    badge: '/static/icons/icon-192.png',
                    tag: 'sync-success'
                });
            }
        }
    } catch (error) {
        console.error('Service Worker: Error al sincronizar', error);
    }
}

// Abrir IndexedDB
function openDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('TaskSyncDB', 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Obtener tareas no sincronizadas
function getUnsyncedTasks(db) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tasks'], 'readonly');
        const objectStore = transaction.objectStore('tasks');
        const index = objectStore.index('synced');
        const request = index.getAll(false);
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Manejo de notificaciones
self.addEventListener('notificationclick', (event) => {
    console.log('Service Worker: Notificación clickeada', event.notification.tag);
    
    event.notification.close();
    
    // Abrir o enfocar la aplicación
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // Si ya hay una ventana abierta, enfocarla
                for (let client of clientList) {
                    if (client.url.includes(self.location.origin) && 'focus' in client) {
                        return client.focus();
                    }
                }
                
                // Si no hay ventana abierta, abrir una nueva
                if (clients.openWindow) {
                    return clients.openWindow('/');
                }
            })
    );
});

// Push notifications (para futura implementación)
self.addEventListener('push', (event) => {
    console.log('Service Worker: Push recibido', event);
    
    const options = {
        body: event.data ? event.data.text() : 'Nueva actualización disponible',
        icon: '/static/icons/icon-192.png',
        badge: '/static/icons/icon-192.png',
        vibrate: [200, 100, 200],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'Ver',
                icon: '/static/icons/icon-192.png'
            },
            {
                action: 'close',
                title: 'Cerrar',
                icon: '/static/icons/icon-192.png'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification('TaskSync PWA', options)
    );
});

// Manejo de acciones de notificación push
self.addEventListener('notificationclose', (event) => {
    console.log('Service Worker: Notificación cerrada', event.notification.tag);
});

// Manejo de mensajes desde la aplicación
self.addEventListener('message', (event) => {
    console.log('Service Worker: Mensaje recibido', event.data);
    
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'SYNC_TASKS') {
        // Registrar sync si está disponible
        if (self.registration.sync) {
            self.registration.sync.register('sync-tasks')
                .then(() => console.log('Service Worker: Sync registrado'))
                .catch((err) => console.log('Service Worker: Error al registrar sync', err));
        }
    }
});

console.log('Service Worker: Cargado');
