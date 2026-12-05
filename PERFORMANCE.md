# Performance Optimizations

This document describes the performance optimizations implemented for Victor Villa.

## Astro Configuration

### Build Optimizations
- **Inline Stylesheets**: Always inline critical CSS for faster initial render
- **CSS Code Splitting**: Split CSS by page for smaller bundles
- **HTML Compression**: Compress HTML output
- **Terser Minification**: Aggressive JavaScript minification with console removal in production

### Vite Configuration
- **External Fonts**: Bundle @fontsource-variable/inter for faster loading
- **Minification**: Using Terser for optimal compression

## Resource Hints

### DNS Prefetch
Pre-resolves DNS for external domains:
- Instagram
- TikTok  
- YouTube

### Preconnect
Early connection to font CDNs for faster font loading.

## Image Optimization

### Victor's Photo
- **Current size**: 696KB (needs optimization)
- **Display size**: 120x120px
- **Attributes**: width, height, loading="lazy", decoding="async"

**TODO for Victor**: Optimize `/public/images/victor-photo.jpg`:
```bash
# Resize to 300x300 (2x for retina) and compress
# Recommended tools: ImageOptim, Squoosh.app, or:
npx sharp-cli --input public/images/victor-photo.jpg \
  --output public/images/victor-photo.jpg \
  --resize 300,300 --quality 85
```

### Image Best Practices
All images use:
- Explicit `width` and `height` attributes (prevents layout shift)
- `loading="lazy"` (deferred loading)
- `decoding="async"` (non-blocking decode)

## Font Optimization

### Inter Variable Font
- Self-hosted via @fontsource-variable/inter
- Variable font = one file for all weights
- Optimized rendering with font-feature-settings
- Text rendering optimized with optimizeLegibility

## CSS Performance

### GPU Acceleration
- Cards use `will-change: transform` for smooth hover animations
- Transitions use hardware-accelerated properties (transform, opacity)

### Critical CSS
- Global styles inlined in `<head>`
- Page-specific styles code-split automatically

## JavaScript Optimization

### Minimal JS
- Astro generates minimal JavaScript by default
- Only interactive components ship JS
- Scroll handlers use `passive: true` for better scrolling performance
- No heavy JavaScript frameworks in production

## Caching Strategy

### Netlify Headers (via netlify.toml)
Static assets are fingerprinted (`_astro/` folder) and can be cached forever:

```toml
[[headers]]
  for = "/_astro/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
```

## Lighthouse Scores (Target)

**Goals:**
- Performance: 95+
- Accessibility: 100
- Best Practices: 100
- SEO: 100

## Future Optimizations

### Not Yet Implemented
1. **Image CDN**: Use Netlify Image CDN for automatic WebP/AVIF conversion
2. **Preload Key Images**: Preload hero images and Victor's photo
3. **Service Worker**: For offline support (if needed)
4. **Font Subsetting**: Create subset of Inter with only needed glyphs

### Quick Wins
- [ ] Optimize victor-photo.jpg (696KB → ~40KB)
- [ ] Add `fetchpriority="high"` to above-the-fold images
- [ ] Consider WebP/AVIF format for all images
- [ ] Review and minimize unused CSS

## Testing Performance

### Local Testing
```bash
npm run build
npx serve dist
# Open Chrome DevTools → Lighthouse → Run audit
```

### Production Testing
1. Deploy to Netlify
2. Run Lighthouse on production URL
3. Check PageSpeed Insights: https://pagespeed.web.dev/
4. Monitor Core Web Vitals

## Monitoring

### Key Metrics to Track
- **LCP** (Largest Contentful Paint): < 2.5s
- **FID** (First Input Delay): < 100ms
- **CLS** (Cumulative Layout Shift): < 0.1
- **TTFB** (Time to First Byte): < 600ms

---

**Last Updated**: December 5, 2026
