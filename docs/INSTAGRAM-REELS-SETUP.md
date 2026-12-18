# Configuración de Reels de Instagram

Esta guía te explica cómo configurar la sincronización automática de tus reels de Instagram con la búsqueda del sitio web.

## Requisitos previos

Tu cuenta de Instagram debe ser una **Cuenta de Creador** o **Cuenta de Empresa**. Si tienes una cuenta personal, primero debes cambiarla:

1. Abre la app de Instagram
2. Ve a tu perfil → ☰ → Ajustes y privacidad
3. Tipo de cuenta y herramientas → Cambiar a cuenta profesional
4. Selecciona **Creador** o **Empresa**

## Paso 1: Crear una app en Meta for Developers

1. Ve a [Meta for Developers](https://developers.facebook.com)
2. Inicia sesión con tu cuenta de Facebook (la misma vinculada a tu Instagram)
3. Haz clic en **Mis apps** → **Crear app**
4. Selecciona el tipo **Ninguno**
5. Introduce los detalles:
   - **Nombre de la app**: `Victor Villa - Reels Sync` (o el nombre que prefieras)
   - **Correo de contacto de la app**: tu email
6. Haz clic en **Crear app**

## Paso 2: Configurar Instagram API

1. En el panel de tu app, ve a **Productos**
2. Busca **Instagram API con inicio de sesión en Instagram**
3. Haz clic en **Configurar**
4. Ve a la pestaña **Configuración básica**
5. Rellena los campos requeridos:
   - **Dominio de la app**: `victorxvilla.netlify.app`
   - **URL de política de privacidad**: la URL de tu política de privacidad
   - **URL de los Términos del servicio**: la URL de tus términos de servicio
6. Guarda los cambios

## Paso 3: Añadirte como usuario de prueba

1. En el panel lateral, ve a **Instagram** → **API setup with Instagram login**
2. Ve a la sección **Usuarios de Instagram**
3. Haz clic en **Añadir usuario de Instagram**
4. Introduce tu nombre de usuario de Instagram (`@Victorxvilla`)
5. Acepta la invitación desde la app de Instagram:
   - Ve a **Ajustes** → **Sitio web y app** → **Apps y sitios web**
   - Busca tu app y acepta la invitación

## Paso 4: Generar el token de acceso de larga duración

**IMPORTANTE**: A partir de enero 2025, Instagram usa nuevos nombres de permisos que empiezan con `instagram_business_`.

### Opción A: Token desde el Panel de la App (Recomendado)

1. En el panel de tu app, ve a **Instagram** → **API setup with Instagram login**
2. En la sección **3. Set up Instagram business login**, haz clic en **Generate token** junto a tu cuenta
3. Inicia sesión con Instagram si te lo pide
4. Copia el token (empieza por `IGQ...`)
5. Este token ya es de **larga duración (60 días)**

### Opción B: Token mediante Graph API Explorer

1. Ve a **Herramientas** → **Graph API Explorer**
2. Selecciona tu app en el menú desplegable
3. En **Permisos**, añade estos permisos:
   - `instagram_business_basic` (obligatorio)
   - `instagram_business_content_publish` (si quieres publicar contenido)
4. Haz clic en **Generar token de acceso**
5. Inicia sesión con Instagram si te lo pide
6. Copia el token (empieza por `IGQ...`)
7. **IMPORTANTE**: Este es un token de corta duración (1 hora). Necesitas convertirlo en uno de larga duración:

### Convertir a token de larga duración

Abre una terminal y ejecuta este comando (reemplaza los valores entre `<>`):

```bash
curl -i -X GET "https://graph.instagram.com/access_token?grant_type=ig_exchange_token&client_secret=<APP_SECRET>&access_token=<SHORT_LIVED_TOKEN>"
```

Donde:
- `<APP_SECRET>`: Lo encuentras en **Configuración básica** de tu app
- `<SHORT_LIVED_TOKEN>`: El token que acabas de copiar

La respuesta incluirá un `access_token` de larga duración (válido 60 días). **Guarda este token**.

## Paso 5: Crear los secretos en GitHub

1. Ve a tu repositorio en GitHub: `https://github.com/victorgzv/victor-x-villa`
2. Haz clic en **Settings** (Configuración)
3. En el menú lateral, ve a **Secrets and variables** → **Actions**
4. Haz clic en **New repository secret** para cada uno de estos secretos:

### Secreto 1: `INSTAGRAM_ACCESS_TOKEN`

- **Name**: `INSTAGRAM_ACCESS_TOKEN`
- **Secret**: Pega el token de larga duración del Paso 4

### Secreto 2: `OPENAI_API_KEY` (opcional pero recomendado para búsqueda temática)

Tras sincronizar cada Reel, el workflow enriquece metadatos temáticos (`title`, `topics`, `places`, `keywords`, `summary`) usados por la búsqueda de `/guias/`.

- **Name**: `OPENAI_API_KEY`
- **Secret**: tu clave de OpenAI (o la del Netlify AI Gateway / proveedor compatible)
- Opcional: `OPENAI_BASE_URL` si usas un endpoint compatible con OpenAI
- Opcional (variable de Actions): `OPENAI_REEL_ENRICH_MODEL` (por defecto `gpt-4o-mini`)

Si **no** configuras `OPENAI_API_KEY`, el job **no falla**: aplica un enriquecimiento determinista en español y sigue. Para re-enriquecer en local:

```bash
npm run enrich:reels          # solo reels sin metadatos
npm run enrich:reels:force    # reescribe todos
```

### Secreto 3: `INSTAGRAM_TOKEN_REFRESH_PAT` (opcional pero recomendado)

Este secreto permite que el workflow renueve automáticamente el token cada día.

1. Ve a [GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens](https://github.com/settings/tokens?type=beta)
2. Haz clic en **Generate new token**
3. Configuración:
   - **Token name**: `Instagram Token Refresh`
   - **Expiration**: 1 año (o sin límite si lo prefieres)
   - **Repository access**: Solo el repositorio `victor-x-villa`
   - **Repository permissions**:
     - **Secrets**: Read and write (Lectura y escritura)
4. Haz clic en **Generate token**
5. Copia el token (empieza por `github_pat_...`)
6. Vuelve a **Secrets and variables** → **Actions** de tu repositorio
7. Crea un nuevo secreto:
   - **Name**: `INSTAGRAM_TOKEN_REFRESH_PAT`
   - **Secret**: Pega el token personal que acabas de crear

## Paso 6: Ejecutar la sincronización por primera vez

1. Ve a la pestaña **Actions** de tu repositorio
2. En el menú lateral, haz clic en **Sync Instagram Reels**
3. Haz clic en **Run workflow** → **Run workflow**
4. Espera a que termine (puede tardar varios minutos)

## Verificar que funciona

1. Ve a la pestaña **Actions** y comprueba que el workflow terminó correctamente (✅)
2. Ve a tu rama `main` y comprueba que hay nuevos archivos en:
   - `src/content/reels/` (archivos `.json` con los datos de cada reel)
   - `public/reels/` (imágenes `.webp` de las miniaturas)
3. Espera a que Netlify despliegue el sitio (unos minutos)
4. Ve a [victorxvilla.netlify.app/guias/](https://victorxvilla.netlify.app/guias/)
5. Busca cualquier palabra que aparezca en tus reels
6. Deberías ver tus reels aparecer primero, seguidos de las guías

## Mantenimiento

- El workflow se ejecuta automáticamente cada día a las **03:00 hora de Bangkok** (20:00 UTC)
- El token se renueva automáticamente cada día (si configuraste `INSTAGRAM_TOKEN_REFRESH_PAT`)
- Los tokens de larga duración expiran tras **60 días**, pero la renovación automática los mantiene activos
- **No necesitas hacer nada más**, todo es automático

## Solución de problemas

### Los reels no aparecen en el sitio

1. Ve a **Actions** y comprueba que el último workflow terminó correctamente
2. Si hay errores, léelos para identificar el problema
3. Comprueba que los secretos están configurados correctamente

### El workflow falla con "INSTAGRAM_ACCESS_TOKEN not set"

El secreto no está configurado. Repasa el Paso 5.

### El workflow falla con "Invalid access token"

El token ha expirado. Vuelve al Paso 4 para generar un nuevo token.

### Los reels se sincronizan pero no aparecen en la búsqueda

1. Comprueba que los archivos JSON existen en `src/content/reels/`
2. Espera a que Netlify termine el despliegue
3. Limpia la caché del navegador y recarga la página

## Recursos adicionales

- [Documentación de Instagram API](https://developers.facebook.com/docs/instagram-api)
- [Tokens de larga duración](https://developers.facebook.com/docs/instagram-basic-display-api/guides/long-lived-access-tokens)
