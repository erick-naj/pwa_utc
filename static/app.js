// Estado de la aplicación
let db;
let tasks = [];
let isOnline = navigator.onLine;
let notificationPermission = 'default';

// Inicializar IndexedDB para almacenamiento local
function initDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('TaskSyncDB', 1);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            db = request.result;
            resolve(db);
        };
        
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains('tasks')) {
                // Usar 'id' como keyPath pero sin autoIncrement
                const objectStore = db.createObjectStore('tasks', { keyPath: 'id' });
                objectStore.createIndex('synced', 'synced', { unique: false });
            }
        };
    });
}

// Guardar tarea en IndexedDB
function saveTaskToDB(task) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tasks'], 'readwrite');
        const objectStore = transaction.objectStore('tasks');
        // Siempre usar put para actualizar o insertar
        const request = objectStore.put(task);
        
        request.onsuccess = () => resolve(task.id);
        request.onerror = () => reject(request.error);
    });
}

// Obtener todas las tareas de IndexedDB
function getTasksFromDB() {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tasks'], 'readonly');
        const objectStore = transaction.objectStore('tasks');
        const request = objectStore.getAll();
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Eliminar tarea de IndexedDB
function deleteTaskFromDB(id) {
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['tasks'], 'readwrite');
        const objectStore = transaction.objectStore('tasks');
        const request = objectStore.delete(id);
        
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

// API: Obtener tareas del servidor
async function fetchTasksFromServer() {
    try {
        const response = await fetch('/api/tasks');
        if (!response.ok) throw new Error('Error al obtener tareas');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}

// API: Crear tarea en el servidor
async function createTaskOnServer(task) {
    try {
        const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        });
        if (!response.ok) throw new Error('Error al crear tarea');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}

// API: Actualizar tarea en el servidor
async function updateTaskOnServer(task) {
    try {
        const response = await fetch('/api/tasks', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        });
        if (!response.ok) throw new Error('Error al actualizar tarea');
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        return null;
    }
}

// API: Eliminar tarea del servidor
async function deleteTaskOnServer(id) {
    try {
        const response = await fetch('/api/tasks', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        if (!response.ok) throw new Error('Error al eliminar tarea');
        return true;
    } catch (error) {
        console.error('Error:', error);
        return false;
    }
}

// Eliminar tareas duplicadas (mantener solo una por ID)
function removeDuplicateTasks(taskList) {
    const uniqueTasks = [];
    const seenIds = new Set();
    
    for (const task of taskList) {
        if (!seenIds.has(task.id)) {
            seenIds.add(task.id);
            uniqueTasks.push(task);
        }
    }
    
    return uniqueTasks;
}

// Sincronizar tareas pendientes
async function syncTasks() {
    if (!isOnline) return;
    
    const unsyncedTasks = tasks.filter(task => !task.synced && typeof task.id === 'string' && task.id.startsWith('temp_'));
    if (unsyncedTasks.length === 0) {
        updateSyncStatus('✓ Sincronizado');
        return;
    }
    
    console.log('Sincronizando', unsyncedTasks.length, 'tareas pendientes...');
    updateSyncStatus('⏳ Sincronizando...');
    
    // Preparar tareas para enviar al servidor (eliminar IDs temporales)
    const tasksToSync = unsyncedTasks.map(task => ({
        id: 0, // Indicar al servidor que son tareas nuevas
        title: task.title,
        completed: task.completed,
        created_at: task.created_at,
        synced: false
    }));
    
    try {
        const response = await fetch('/api/tasks/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ tasks: tasksToSync })
        });
        
        if (response.ok) {
            const allServerTasks = await response.json();
            console.log('Tareas recibidas del servidor:', allServerTasks.length);
            
            // Eliminar todas las tareas con IDs temporales
            for (const localTask of unsyncedTasks) {
                const taskIndex = tasks.findIndex(t => t.id === localTask.id);
                if (taskIndex !== -1) {
                    tasks.splice(taskIndex, 1);
                }
                // Eliminar de IndexedDB
                await deleteTaskFromDB(localTask.id);
                console.log('Tarea temporal eliminada:', localTask.id);
            }
            
            // Agregar todas las tareas del servidor
            for (const serverTask of allServerTasks) {
                // Verificar si ya existe
                const existingIndex = tasks.findIndex(t => t.id === serverTask.id);
                if (existingIndex !== -1) {
                    // Actualizar tarea existente
                    tasks[existingIndex] = { ...serverTask, synced: true };
                } else {
                    // Agregar nueva tarea
                    tasks.push({ ...serverTask, synced: true });
                }
                // Guardar en IndexedDB
                await saveTaskToDB({ ...serverTask, synced: true });
            }
            
            // Eliminar duplicados
            tasks = removeDuplicateTasks(tasks);
            
            updateSyncStatus('✓ Sincronizado');
            renderTasks();
            showToast('✓ Tareas sincronizadas correctamente');
        } else {
            console.error('Error en respuesta de sincronización');
            updateSyncStatus('⚠ Error de sincronización');
            showToast('⚠ No se pudieron sincronizar las tareas');
        }
    } catch (error) {
        console.error('Error al sincronizar:', error);
        updateSyncStatus('⚠ Error de sincronización');
        showToast('⚠ Error al sincronizar');
    }
}

// Cargar tareas (fusiona local y servidor correctamente)
async function loadTasks() {
    console.log('Cargando tareas...');
    
    // Siempre cargar tareas locales primero
    const localTasks = await getTasksFromDB();
    console.log('Tareas locales:', localTasks.length);
    
    if (isOnline) {
        // Intentar obtener tareas del servidor
        const serverTasks = await fetchTasksFromServer();
        
        if (serverTasks) {
            console.log('Tareas del servidor:', serverTasks.length);
            
            // Crear un mapa de tareas del servidor por ID
            const serverTasksMap = new Map();
            serverTasks.forEach(task => serverTasksMap.set(task.id, task));
            
            // Combinar tareas: prioridad al servidor, agregar locales no sincronizadas
            const combinedTasks = [...serverTasks];
            const serverIds = new Set(serverTasks.map(t => t.id));
            
            // Agregar tareas locales que no están en el servidor (no sincronizadas)
            for (const localTask of localTasks) {
                // Solo agregar si no está en el servidor y es una tarea local (ID temporal)
                if (!serverIds.has(localTask.id) && (typeof localTask.id === 'string' && localTask.id.startsWith('temp_'))) {
                    combinedTasks.push(localTask);
                }
            }
            
            tasks = combinedTasks;
            
            // Actualizar IndexedDB con las tareas del servidor
            for (const task of serverTasks) {
                await saveTaskToDB(task);
            }
            
            // Sincronizar tareas locales pendientes si las hay
            const unsyncedTasks = tasks.filter(t => !t.synced && typeof t.id === 'string' && t.id.startsWith('temp_'));
            if (unsyncedTasks.length > 0) {
                console.log('Sincronizando tareas pendientes:', unsyncedTasks.length);
                setTimeout(() => syncTasks(), 1000);
            }
        } else {
            // Si falla el servidor, usar tareas locales
            tasks = localTasks;
            console.log('Usando solo tareas locales (servidor falló)');
        }
    } else {
        // Offline: usar solo tareas locales
        tasks = localTasks;
        console.log('Offline: usando tareas locales');
    }
    
    // Eliminar duplicados basados en ID
    tasks = removeDuplicateTasks(tasks);
    console.log('Tareas finales:', tasks.length);
    
    renderTasks();
}

// Agregar nueva tarea
async function addTask(title) {
    console.log('Agregando tarea:', title);
    
    const task = {
        title: title,
        completed: false,
        created_at: new Date().toISOString(),
        synced: false
    };
    
    if (isOnline) {
        // Intentar crear en el servidor
        const serverTask = await createTaskOnServer(task);
        if (serverTask) {
            // Tarea creada exitosamente en el servidor
            task.id = serverTask.id;
            task.synced = true;
            await saveTaskToDB(task);
            tasks.unshift(task);
            console.log('Tarea agregada al servidor:', task.id);
            showToast('✓ Tarea agregada');
        } else {
            // Falló el servidor, guardar local con ID temporal
            task.id = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            task.synced = false;
            await saveTaskToDB(task);
            tasks.unshift(task);
            console.log('Tarea guardada localmente (servidor falló):', task.id);
            showToast('📴 Tarea guardada localmente');
        }
    } else {
        // Offline: guardar con ID temporal
        task.id = 'temp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        task.synced = false;
        await saveTaskToDB(task);
        tasks.unshift(task);
        console.log('Tarea guardada localmente (offline):', task.id);
        showToast('📴 Tarea guardada localmente');
    }
    
    renderTasks();
    
    // Programar notificación
    if (notificationPermission === 'granted') {
        scheduleNotification(task);
    }
}

// Actualizar tarea
async function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    task.completed = !task.completed;
    task.synced = false;
    
    if (isOnline) {
        const updated = await updateTaskOnServer(task);
        if (updated) {
            task.synced = true;
        }
    }
    
    await saveTaskToDB(task);
    renderTasks();
    
    if (task.completed) {
        showToast('✓ Tarea completada');
    }
}

// Eliminar tarea
async function deleteTask(id) {
    const taskIndex = tasks.findIndex(t => t.id === id);
    if (taskIndex === -1) return;
    
    if (isOnline) {
        await deleteTaskOnServer(id);
    }
    
    await deleteTaskFromDB(id);
    tasks.splice(taskIndex, 1);
    renderTasks();
    showToast('🗑 Tarea eliminada');
}

// Renderizar tareas
function renderTasks() {
    const tasksList = document.getElementById('tasks-list');
    const emptyState = document.getElementById('empty-state');
   
    
    if (tasks.length === 0) {
        tasksList.innerHTML = '';
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');
        
        tasksList.innerHTML = tasks.map(task => `
            <div class="task-item ${task.completed ? 'completed' : ''}">
                <input 
                    type="checkbox" 
                    class="task-checkbox" 
                    ${task.completed ? 'checked' : ''}
                    onchange="toggleTask(${task.id})"
                >
                <div class="task-content">
                    <div class="task-title">${escapeHtml(task.title)}</div>
                    <div class="task-meta">
                        <span>${formatDate(task.created_at)}</span>
                        <span class="sync-badge ${task.synced ? 'synced' : 'pending'}">
                            ${task.synced ? '✓ Sincronizado' : '⏳ Pendiente'}
                        </span>
                    </div>
                </div>
                <button class="task-delete" onclick="deleteTask(${task.id})">🗑</button>
            </div>
        `).join('');
    }
    
    updateStats();
}

// Actualizar estadísticas
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    
    document.getElementById('total-tasks').textContent = `Total: ${total}`;
    document.getElementById('pending-tasks').textContent = `Pendientes: ${pending}`;
    document.getElementById('completed-tasks').textContent = `Completadas: ${completed}`;
}

// Actualizar estado de conexión
async function updateOnlineStatus() {
    const statusElement = document.getElementById('online-status');
    isOnline = navigator.onLine;
    
    if (isOnline) {
        statusElement.textContent = '🟢 Online';
        statusElement.className = 'status online';
        // Recargar tareas cuando vuelva la conexión (esto sincronizará automáticamente)
        await loadTasks();
    } else {
        statusElement.textContent = '🔴 Offline';
        statusElement.className = 'status offline';
    }
}

// Actualizar estado de sincronización
function updateSyncStatus(text) {
    document.getElementById('sync-status').textContent = text;
}

// Mostrar toast
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Formatear fecha
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Ahora';
    if (minutes < 60) return `Hace ${minutes}m`;
    if (hours < 24) return `Hace ${hours}h`;
    if (days < 7) return `Hace ${days}d`;
    return date.toLocaleDateString('es-ES');
}

// Escapar HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Solicitar permisos de notificación
async function requestNotificationPermission() {
    if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        notificationPermission = permission;
        
        if (permission === 'granted') {
            showToast('✓ Notificaciones habilitadas');
            document.getElementById('notification-banner').classList.add('hidden');
        } else {
            showToast('❌ Notificaciones rechazadas');
        }
    }
}

// Programar notificación
function scheduleNotification(task) {
    if ('serviceWorker' in navigator && notificationPermission === 'granted') {
        navigator.serviceWorker.ready.then(registration => {
            // Notificación después de 10 segundos (demo)
            setTimeout(() => {
                registration.showNotification('Recordatorio de Tarea', {
                    body: `No olvides: ${task.title}`,
                    icon: '/static/icons/icon-192.png',
                    badge: '/static/icons/icon-192.png',
                    vibrate: [200, 100, 200],
                    tag: `task-${task.id}`,
                    requireInteraction: false
                });
            }, 10000);
        });
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', async () => {
    // Inicializar IndexedDB
    await initDB();
    
    // Registrar Service Worker
    if ('serviceWorker' in navigator) {
        try {
            const registration = await navigator.serviceWorker.register('/static/sw.js');
            console.log('Service Worker registrado:', registration);
        } catch (error) {
            console.error('Error al registrar Service Worker:', error);
        }
    }
    
    // Cargar tareas
    await loadTasks();
    
    // Verificar permisos de notificación
    if ('Notification' in window) {
        notificationPermission = Notification.permission;
        if (notificationPermission === 'default') {
            document.getElementById('notification-banner').classList.remove('hidden');
        } else if (notificationPermission === 'granted') {
            document.getElementById('notification-banner').classList.add('hidden');
        }
    } else {
        document.getElementById('notification-banner').classList.add('hidden');
    }
    
    // Agregar tarea
    document.getElementById('add-task-btn').addEventListener('click', () => {
        const input = document.getElementById('task-input');
        const title = input.value.trim();
        
        if (title) {
            addTask(title);
            input.value = '';
        }
    });
    
    // Agregar tarea con Enter
    document.getElementById('task-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('add-task-btn').click();
        }
    });
    
    // Habilitar notificaciones
    document.getElementById('enable-notifications').addEventListener('click', requestNotificationPermission);
    
    // Descartar banner
    document.getElementById('dismiss-banner').addEventListener('click', () => {
        document.getElementById('notification-banner').classList.add('hidden');
    });
    
    // Eventos de conexión
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    
    // Actualizar estado inicial
    updateOnlineStatus();
    
    // Sincronizar periódicamente
    setInterval(() => {
        if (isOnline) {
            syncTasks();
        }
    }, 30000); // Cada 30 segundos
});
