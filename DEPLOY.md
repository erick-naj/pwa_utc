# 🚀 Guía de Despliegue en Render

Esta guía te ayudará a desplegar tu aplicación PWA en Render paso a paso.

## 📋 Pre-requisitos

1. Cuenta en [Render](https://render.com) (gratis)
2. Cuenta en [GitHub](https://github.com) o [GitLab](https://gitlab.com)
3. Tu código subido a un repositorio Git

## 🔧 Paso 1: Preparar el Repositorio

1. **Inicializar Git (si aún no lo has hecho)**
   ```bash
   cd /Users/erickivannajeracisneros/Desktop/go-pwa-app
   git init
   git add .
   git commit -m "Initial commit: PWA con Go, SQLite y notificaciones"
   ```

2. **Crear repositorio en GitHub**
   - Ve a https://github.com/new
   - Nombra tu repositorio (ej: `go-pwa-tasksync`)
   - NO inicialices con README, .gitignore ni licencia (ya los tienes)
   - Haz clic en "Create repository"

3. **Subir código a GitHub**
   ```bash
   git remote add origin https://github.com/TU_USUARIO/go-pwa-tasksync.git
   git branch -M main
   git push -u origin main
   ```

## ☁️ Paso 2: Desplegar en Render

### Opción A: Despliegue Automático con Blueprint (Recomendado)

1. **Ir a Render Dashboard**
   - Visita https://dashboard.render.com
   - Haz clic en "New +" → "Blueprint"

2. **Conectar Repositorio**
   - Selecciona "Connect GitHub" o "Connect GitLab"
   - Autoriza Render a acceder a tus repositorios
   - Busca y selecciona tu repositorio `go-pwa-tasksync`

3. **Configurar Blueprint**
   - Render detectará automáticamente el archivo `render.yaml`
   - Revisa la configuración:
     * Service name: `go-pwa-app`
     * Environment: `Docker`
     * Plan: `Free`
     * Region: `Oregon`
   - Haz clic en "Apply"

4. **Esperar el Deploy**
   - Render construirá la imagen Docker
   - Desplegará tu aplicación
   - Proceso completo: 3-5 minutos

5. **Acceder a tu App**
   - URL: `https://go-pwa-app-XXXX.onrender.com`
   - Render te proporcionará la URL exacta

### Opción B: Despliegue Manual

1. **Crear Web Service**
   - En Render Dashboard, haz clic en "New +" → "Web Service"
   - Selecciona "Build and deploy from a Git repository"
   - Conecta tu repositorio

2. **Configurar el Servicio**
   ```
   Name: go-pwa-app
   Region: Oregon (o el más cercano)
   Branch: main
   Runtime: Docker
   Plan: Free
   ```

3. **Variables de Entorno (opcional)**
   ```
   PORT=8080
   ```

4. **Deploy**
   - Haz clic en "Create Web Service"
   - Render comenzará el build y deploy automáticamente

## 🔍 Paso 3: Verificar el Despliegue

1. **Revisar Logs**
   - En el dashboard de Render, ve a "Logs"
   - Deberías ver: `🚀 Servidor iniciado en http://localhost:8080`

2. **Probar la Aplicación**
   - Abre la URL proporcionada por Render
   - Verifica que la PWA carga correctamente
   - Prueba crear una tarea
   - Verifica que funcione offline (modo avión)

3. **Instalar como PWA**
   - En Chrome/Edge: Busca el ícono de instalación en la barra de direcciones
   - En móvil: Menú → "Instalar aplicación"

## 🔄 Actualizaciones Automáticas

Cada vez que hagas `git push` a tu rama principal, Render:
1. Detectará el cambio automáticamente
2. Construirá una nueva imagen Docker
3. Desplegará la nueva versión
4. Sin downtime (zero-downtime deployment)

```bash
# Hacer cambios
git add .
git commit -m "Descripción de cambios"
git push

# Render se actualiza automáticamente
```

## 🛠️ Configuración Avanzada

### Persistencia de Datos (Importante)

⚠️ **Nota**: El plan gratuito de Render NO persiste los archivos entre deploys. 
Para producción real, considera:

1. **Actualizar a plan Starter ($7/mes)** con disco persistente
2. **O migrar a PostgreSQL** (recomendado para producción):
   ```bash
   # Render ofrece PostgreSQL gratuito
   # Necesitarías actualizar el código para usar PostgreSQL en lugar de SQLite
   ```

### Custom Domain

1. Ve a tu servicio en Render
2. Clic en "Settings" → "Custom Domain"
3. Agrega tu dominio (ej: `tasksync.tudominio.com`)
4. Configura DNS según instrucciones de Render

### Variables de Entorno Adicionales

```env
PORT=8080
GO_ENV=production
DATABASE_URL=postgres://... (si migras a PostgreSQL)
```

## 📊 Monitoreo

### Logs en Tiempo Real
```bash
# Instalar Render CLI
brew install render

# Ver logs
render logs
```

### Métricas
- En Dashboard → Tu servicio → "Metrics"
- CPU, Memoria, Request count, Response time

## 🐛 Solución de Problemas

### Error: "Application failed to respond"
- Verifica que el puerto sea `8080` o el configurado en `PORT`
- Revisa los logs para errores de inicialización

### Build Fails
- Verifica que `Dockerfile` esté correctamente configurado
- Asegúrate de que `go.mod` y `go.sum` estén actualizados
- Revisa logs de build en Render

### Base de datos se borra
- Normal en plan gratuito (filesystem efímero)
- Migra a plan Starter o usa PostgreSQL

### HTTPS/SSL
- ✅ Render proporciona HTTPS automáticamente
- No necesitas configuración adicional

## 📱 Configuración de Notificaciones Push (Opcional)

Para notificaciones push reales (no solo locales):

1. **Configurar Firebase Cloud Messaging (FCM)**
2. **O usar Web Push con VAPID keys**
3. **Actualizar el Service Worker** con las credenciales

(Esto requiere configuración adicional - consulta la documentación de Web Push)

## 💰 Costos

### Plan Gratuito
- ✅ 750 horas/mes (suficiente para 1 servicio)
- ✅ HTTPS incluido
- ✅ Auto-deploy desde Git
- ⚠️ Se duerme tras 15 min de inactividad
- ⚠️ Filesystem efímero (no persiste datos)

### Plan Starter ($7/mes)
- ✅ Sin suspensión
- ✅ Disco persistente
- ✅ Más recursos

## 🎉 ¡Listo!

Tu PWA está ahora desplegada y accesible globalmente. Puedes compartir la URL con cualquiera.

### URLs Importantes
- **Tu App**: https://go-pwa-app-XXXX.onrender.com
- **Dashboard**: https://dashboard.render.com
- **Docs**: https://render.com/docs

### Próximos Pasos
1. ✅ Personaliza el nombre y colores en `manifest.json`
2. ✅ Agrega tu propio dominio
3. ✅ Configura notificaciones push reales
4. ✅ Migra a PostgreSQL para persistencia
5. ✅ Agrega analytics y monitoreo

---

## 📞 Soporte

- **Render Docs**: https://render.com/docs
- **Community**: https://community.render.com
- **Status**: https://status.render.com

¡Disfruta tu PWA desplegada! 🚀
