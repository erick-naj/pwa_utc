# TaskSync PWA 📝

Aplicación web progresiva (PWA) de gestión de tareas con sincronización offline, construida con Go y SQLite.

## 🚀 Características

- ✅ **PWA Completa**: Funciona offline y se puede instalar en dispositivos
- 💾 **SQLite**: Base de datos persistente en el servidor
- 🔄 **Sincronización**: Sincronización automática cuando hay conexión
- 📱 **Notificaciones**: Push notifications y recordatorios
- 🎨 **UI Moderna**: Interfaz responsiva y atractiva
- 🌐 **Offline First**: Funciona sin conexión usando IndexedDB

## 📋 Requisitos

- Go 1.21 o superior
- SQLite3
- Python 3 (opcional, para generar íconos)
- Pillow (opcional, para íconos): `pip3 install pillow`

## 🛠️ Instalación Local

1. **Clonar el repositorio**
   ```bash
   git clone <tu-repo>
   cd go-pwa-app
   ```

2. **Instalar dependencias de Go**
   ```bash
   go mod download
   ```

3. **Generar íconos (opcional)**
   ```bash
   pip3 install pillow
   python3 create-icons.py
   ```

4. **Ejecutar la aplicación**
   ```bash
   go run main.go
   ```

5. **Abrir en el navegador**
   ```
   http://localhost:8080
   ```

## 🐳 Despliegue con Docker

1. **Construir imagen**
   ```bash
   docker build -t go-pwa-app .
   ```

2. **Ejecutar contenedor**
   ```bash
   docker run -p 8080:8080 go-pwa-app
   ```

## ☁️ Despliegue en Render

### Opción 1: Desde el Dashboard de Render

1. Crea una cuenta en [Render](https://render.com)
2. Haz clic en "New +" → "Web Service"
3. Conecta tu repositorio de GitHub/GitLab
4. Render detectará automáticamente el `render.yaml`
5. Haz clic en "Create Web Service"

### Opción 2: Usando Render CLI

1. Instala Render CLI:
   ```bash
   brew install render
   ```

2. Inicia sesión:
   ```bash
   render login
   ```

3. Despliega:
   ```bash
   render deploy
   ```

### Opción 3: Blueprint (render.yaml)

El archivo `render.yaml` ya está configurado. Solo necesitas:

1. Push tu código a GitHub/GitLab
2. En Render, selecciona "Blueprints"
3. Conecta tu repositorio
4. Render leerá `render.yaml` y configurará todo automáticamente

## 🌐 Variables de Entorno

- `PORT`: Puerto del servidor (default: 8080)

## 📁 Estructura del Proyecto

```
go-pwa-app/
├── main.go                 # Servidor Go con API REST
├── go.mod                  # Dependencias de Go
├── go.sum                  # Checksums de dependencias
├── Dockerfile              # Configuración Docker
├── render.yaml             # Configuración para Render
├── create-icons.py         # Script para generar íconos
├── static/
│   ├── index.html         # Página principal
│   ├── styles.css         # Estilos CSS
│   ├── app.js             # Lógica del frontend
│   ├── sw.js              # Service Worker
│   ├── manifest.json      # Manifiesto PWA
│   └── icons/             # Íconos de la PWA
└── tasks.db               # Base de datos SQLite (se crea automáticamente)
```

## 🔧 API Endpoints

### GET `/api/tasks`
Obtiene todas las tareas

### POST `/api/tasks`
Crea una nueva tarea
```json
{
  "title": "Mi tarea",
  "completed": false
}
```

### PUT `/api/tasks`
Actualiza una tarea existente
```json
{
  "id": 1,
  "title": "Tarea actualizada",
  "completed": true
}
```

### DELETE `/api/tasks`
Elimina una tarea
```json
{
  "id": 1
}
```

### POST `/api/tasks/sync`
Sincroniza tareas pendientes
```json
{
  "tasks": [...]
}
```

## 🎯 Características PWA

### Service Worker
- Cache de recursos estáticos
- Sincronización en segundo plano
- Estrategia Network First para API
- Estrategia Cache First para recursos

### Manifest
- Instalable en dispositivos
- Modo standalone
- Íconos adaptativos
- Shortcuts de aplicación

### Offline Support
- IndexedDB para almacenamiento local
- Sincronización automática al reconectar
- Indicador de estado de conexión

## 🔔 Notificaciones

La app solicita permisos para notificaciones y puede:
- Enviar recordatorios de tareas
- Notificar sincronizaciones exitosas
- Alertas personalizadas

## 📱 Instalación como PWA

### Android/Chrome
1. Abre la app en Chrome
2. Menú → "Instalar aplicación" o "Añadir a pantalla de inicio"

### iOS/Safari
1. Abre la app en Safari
2. Tap en el botón compartir
3. "Añadir a pantalla de inicio"

### Desktop (Chrome/Edge)
1. Abre la app
2. Busca el ícono de instalación en la barra de direcciones
3. Clic en "Instalar"

## 🧪 Testing

Para probar la funcionalidad offline:
1. Abre DevTools (F12)
2. Ve a la pestaña "Network"
3. Selecciona "Offline" en el dropdown
4. La app debería seguir funcionando

## 🤝 Contribuciones

Las contribuciones son bienvenidas. Por favor:
1. Fork el proyecto
2. Crea una rama para tu feature
3. Commit tus cambios
4. Push a la rama
5. Abre un Pull Request

## 📄 Licencia

MIT License - siéntete libre de usar este proyecto como desees.

## 🐛 Solución de Problemas

### La base de datos no se crea
Asegúrate de que el directorio tiene permisos de escritura

### Los íconos no aparecen
Ejecuta `python3 create-icons.py` para generarlos

### Error de CORS
Verifica que el backend permita las solicitudes desde tu dominio

### Service Worker no se registra
Asegúrate de usar HTTPS en producción (Render lo proporciona automáticamente)

## 📞 Soporte

Para problemas o preguntas, abre un issue en GitHub.

---

Hecho con ❤️ usando Go, SQLite y PWA
