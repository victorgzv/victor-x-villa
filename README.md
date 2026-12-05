# Victor Villa - Guías para vivir en Tailandia

Sitio web de guías en español para vivir en Tailandia y otros destinos del Sudeste Asiático.

## 🚀 Stack Tecnológico

- **Framework**: Astro 7.4 (SSG)
- **CMS**: Sveltia CMS (compatible con Decap/Netlify CMS)
- **Estilos**: CSS nativo con variables
- **Fuente**: Inter Variable (self-hosted)
- **Deployment**: Netlify (recomendado)

## 📁 Estructura del Proyecto

```
victor-villa/
├── src/
│   ├── content/              # Colecciones de contenido (Markdown/JSON)
│   │   ├── paises/           # Países (Tailandia, etc.)
│   │   ├── categorias/       # Categorías de guías
│   │   └── guias/            # Guías individuales (Markdown)
│   ├── layouts/              # Layouts de página
│   ├── components/           # Componentes reutilizables
│   ├── pages/                # Rutas del sitio
│   └── styles/               # Estilos globales
├── public/
│   ├── admin/                # Sveltia CMS
│   │   ├── index.html
│   │   └── config.yml        # ⚠️ Configurar repo y OAuth
│   ├── images/               # Imágenes subidas vía CMS
│   └── robots.txt            # Permite crawlers de IA
└── netlify.toml              # Configuración de build
```

## 🛠️ Desarrollo Local

### Instalación

```bash
npm install
```

### Comandos

```bash
npm run dev          # Servidor de desarrollo en http://localhost:4321
npm run build        # Build de producción
npm run preview      # Preview del build
```

### Editar contenido localmente

Sveltia CMS soporta edición local sin necesidad de GitHub:

1. Inicia el servidor: `npm run dev`
2. Abre `http://localhost:4321/admin`
3. Haz clic en "Work Locally" en la pantalla de login
4. Los cambios se guardan directamente en los archivos locales

## 📝 Gestión de Contenido

### Colecciones

#### Países (`src/content/paises/`)
Archivos JSON que definen los países cubiertos.

```json
{
  "title": "Tailandia",
  "slug": "tailandia",
  "intro": "Todo lo que necesitas saber...",
  "order": 1
}
```

#### Categorías (`src/content/categorias/`)
Archivos JSON para categorizar las guías.

```json
{
  "title": "Visados",
  "slug": "visados"
}
```

#### Guías (`src/content/guias/`)
Archivos Markdown con frontmatter completo.

```markdown
---
title: "Título de la guía"
pais: tailandia
categoria: visados
excerpt: "Resumen corto de la guía"
draft: false
published: 2026-12-01
metaDescription: "Meta descripción opcional para SEO"
---

Contenido en Markdown...
```

## 🚀 Deployment en Netlify

### 1. Preparar el repositorio

Primero, crea un repositorio en GitHub y sube el código:

```bash
# En la raíz del proyecto
git add .
git commit -m "Initial commit: Victor Villa site"
git remote add origin https://github.com/TU-USUARIO/victor-villa.git
git push -u origin main
```

### 2. Deploy en Netlify

1. Ve a [app.netlify.com](https://app.netlify.com)
2. Haz clic en "Add new site" → "Import an existing project"
3. Conecta tu repositorio de GitHub
4. Netlify detectará automáticamente la configuración de `netlify.toml`
5. Haz clic en "Deploy"

**Configuración de build (ya incluida en netlify.toml):**
- Build command: `npm run build`
- Publish directory: `dist`
- Node version: 20

### 3. Configurar variable de entorno (opcional)

En Netlify → Site settings → Environment variables:

- **Variable**: `PUBLIC_SITE_URL`
- **Value**: `https://tu-dominio.netlify.app` (o tu dominio custom)

### 4. Configurar Sveltia CMS con GitHub OAuth

Sveltia CMS necesita autenticación GitHub para editar contenido desde producción.

#### Opción A: Cloudflare Workers (Recomendado)

Usa [`sveltia-cms-auth`](https://github.com/sveltia/sveltia-cms-auth) para OAuth:

1. Despliega el helper en Cloudflare Workers siguiendo su README
2. Obtén la URL de tu Worker (ej: `https://your-auth.workers.dev`)
3. Actualiza `public/admin/config.yml`:

```yaml
backend:
  name: github
  repo: TU-USUARIO/victor-villa
  branch: main
  base_url: https://your-auth.workers.dev  # URL de tu Worker
```

#### Opción B: Netlify Functions

Otra opción es usar Netlify Functions. Consulta la [documentación de Sveltia CMS](https://github.com/sveltia/sveltia-cms/blob/main/README.md#oauth).

#### Crear OAuth App en GitHub

Sea cual sea la opción, necesitas crear una OAuth App:

1. Ve a GitHub → Settings → Developer settings → OAuth Apps
2. Crea una nueva OAuth App:
   - **Application name**: Victor Villa CMS
   - **Homepage URL**: `https://tu-sitio.netlify.app`
   - **Authorization callback URL**: URL de tu helper OAuth
3. Copia el Client ID y Client Secret
4. Configúralos en tu helper OAuth (Cloudflare Workers o Netlify)

### 5. Acceder al CMS

Una vez configurado:

1. Ve a `https://tu-sitio.netlify.app/admin`
2. Haz clic en "Login with GitHub"
3. Autoriza la aplicación
4. ¡Ya puedes editar contenido!

## 🎨 Personalización

### Colores

Edita las variables CSS en `src/styles/global.css`:

```css
:root {
  --bg: #f2f2ed;
  --ink: #111;
  --blue: #1726f0;
  /* ... */
}
```

### Logo y Favicon

- **Favicon**: Reemplaza `public/favicon.svg`
- **Logo**: Edita el texto en `src/layouts/BaseLayout.astro` (línea ~125)

### Open Graph Image

Crea una imagen por defecto en `public/og-default.png` (1200x630px recomendado).

## 🔍 SEO y AI Search (GEO)

El sitio incluye optimizaciones para buscadores tradicionales y AI:

- ✅ Sitemap XML (`/sitemap-index.xml`)
- ✅ robots.txt que permite crawlers de IA (GPTBot, ClaudeBot, Perplexity, etc.)
- ✅ Meta tags (title, description, OG, Twitter)
- ✅ Canonical URLs
- ✅ JSON-LD (Article, BreadcrumbList, FAQPage, WebSite, Person)
- ✅ `/llms.txt` - Índice legible para modelos de IA
- ✅ RSS feed (`/rss.xml`)
- ✅ Semántica HTML correcta
- ✅ Respeta `prefers-reduced-motion`

### Configurar el sitio URL

Establece la variable `PUBLIC_SITE_URL` en Netlify o en un archivo `.env`:

```
PUBLIC_SITE_URL=https://victorxvilla.netlify.app
```

Esto se usa para:
- Canonical URLs
- Open Graph URLs
- Sitemap
- RSS feed

## 📱 Diseño Responsive

El sitio está optimizado para:
- 📱 Mobile: 390px (iPhone 14 Pro como referencia)
- 💻 Desktop: 1440px+

La navegación se adapta automáticamente:
- Mobile: Pills horizontales sin hamburger
- Desktop: Nav bar completo

## ⚠️ Contenido Placeholder

Los archivos de ejemplo están claramente marcados:

- `src/content/guias/ejemplo-*.md` - Guías de ejemplo con contenido Lorem Ipsum
- `/sobre-mi` - Página "Sobre mí" con placeholders para personalizar

**TODO para Victor:**
1. Reemplazar las 3 guías de ejemplo con contenido real
2. Personalizar la página "Sobre mí"
3. Crear un `public/og-default.png` (1200x630px)
4. Agregar más países según sea necesario

## 📊 Lighthouse

El sitio está optimizado para:
- ⚡ Performance: Fast build, minimal JS
- ♿ Accessibility: Semantic HTML, proper landmarks
- 🔍 SEO: Structured data, meta tags
- 💚 Best Practices: Security headers en Netlify

## 🤝 Contribuir

Este es un proyecto personal de Victor Villa. Para sugerencias o errores, contacta:

- Instagram: [@victorxvilla](https://www.instagram.com/victorxvilla/)

## 📄 Licencia

Todos los derechos reservados © Victor Villa

---

**Creado con** ❤️ **en Bangkok, Tailandia**
