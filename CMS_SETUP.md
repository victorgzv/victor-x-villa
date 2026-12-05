# Sveltia CMS Setup Guide

This project uses [Sveltia CMS](https://github.com/sveltia/sveltia-cms) for content management. Sveltia CMS is a modern, Git-based CMS that's compatible with Netlify CMS/Decap CMS.

## Local Development

### Starting the Development Server

To run the site with CMS support in local development:

```bash
npm run dev
```

This command will start:
- **Astro dev server** on `http://localhost:4321`
- **CMS proxy server** on `http://localhost:8081`

### Accessing the CMS

Once the dev server is running, access the CMS at:

```
http://localhost:4321/admin
```

In local development mode, the CMS will work directly with your local Git repository without requiring authentication.

## How It Works

### Local Development Mode

The configuration uses `local_backend: true` which enables:
- Direct editing of local files
- No authentication required
- Changes are saved to your local Git repository
- You can commit and push changes using Git

The `netlify-cms-proxy-server` acts as a bridge between the CMS interface and your local Git repository.

### Production Mode (Netlify)

When deployed to Netlify, the CMS will:
- Use `git-gateway` backend
- Require Netlify Identity authentication
- Push changes directly to your GitHub repository
- Trigger automatic deployments on content changes

## Content Structure

The CMS manages three main collections:

### 1. Países (Countries)
- Location: `src/content/paises/`
- Format: JSON
- Fields: Title, Slug, Intro, Cover Image, Order

### 2. Categorías (Categories)
- Location: `src/content/categorias/`
- Format: JSON
- Fields: Title, Slug

### 3. Guías (Guides)
- Location: `src/content/guias/`
- Format: Markdown with frontmatter
- Fields: Title, Country, Category, Excerpt, Cover Image, Content, Draft status, Published date, Updated date, Meta Description

## Troubleshooting

### "Unexpected Error" when accessing /admin

If you see an error when accessing the CMS:
1. Make sure both servers are running (check the terminal output)
2. The proxy server should be listening on port 8081
3. Try restarting the dev server: `npm run dev`

### Cannot save changes

If the CMS can't save changes:
1. Ensure you have write permissions in the project directory
2. Check that there are no Git conflicts in your repository
3. Make sure the content folders exist and are writable

### Port conflicts

If port 8081 is already in use:
- Stop any other processes using that port
- Or modify the proxy server port in `package.json`

## Manual Scripts

If you need to run the servers separately:

```bash
# Run only Astro dev server
npm run dev:astro

# Run only CMS proxy server
npm run dev:cms-proxy
```

## Media Files

- **Upload location**: `public/images/`
- **Public URL**: `/images/`

Uploaded images will be stored in the `public/images` directory and will be served at `/images/` in the browser.

## Git Workflow

After making changes in the CMS:
1. Review changes: `git status`
2. Stage changes: `git add .`
3. Commit: `git commit -m "Update content via CMS"`
4. Push: `git push`

The CMS automatically stages files, but you need to commit and push manually when working locally.
