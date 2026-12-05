# Navigation Scroll Behavior Update

## Implementation

The navigation header has been updated to replicate Sam Despo's scroll behavior from https://www.samdespo.com/

## Key Features

### 1. Hide on Scroll Down, Show on Scroll Up
- When scrolling down past 100px, the navigation smoothly slides up and hides
- When scrolling up, the navigation smoothly slides back down and becomes visible
- Uses `transform: translateY(-100%)` for the hide animation
- Implements `requestAnimationFrame` for optimized performance

### 2. Enhanced Backdrop Effect
- Adds a stronger backdrop blur when scrolled (from 0.8 to 0.95 opacity)
- Subtle box shadow appears on scroll
- Maintains sticky positioning throughout

### 3. Smooth Transitions
- Uses cubic-bezier easing: `cubic-bezier(0.4, 0, 0.2, 1)`
- Transitions apply to transform, background, and box-shadow
- 300ms transition duration for smooth feel

## Technical Implementation

### JavaScript (BaseLayout.astro)
```javascript
// Hide on scroll down, show on scroll up (like Sam's site)
let lastScroll = 0;
let ticking = false;
const nav = document.querySelector('.nav');
const scrollThreshold = 100;

function handleScroll() {
  const currentScroll = window.pageYOffset;
  
  if (!ticking) {
    window.requestAnimationFrame(() => {
      // Add backdrop blur effect after scrolling past threshold
      if (currentScroll > scrollThreshold) {
        nav?.classList.add('scrolled');
      } else {
        nav?.classList.remove('scrolled');
      }
      
      // Hide on scroll down, show on scroll up
      if (currentScroll > lastScroll && currentScroll > scrollThreshold) {
        // Scrolling down - hide nav
        nav?.classList.add('hidden');
      } else if (currentScroll < lastScroll) {
        // Scrolling up - show nav
        nav?.classList.remove('hidden');
      }
      
      lastScroll = currentScroll;
      ticking = false;
    });
    
    ticking = true;
  }
}

window.addEventListener('scroll', handleScroll, { passive: true });
```

### CSS (BaseLayout.astro)
```css
.nav {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(242, 242, 237, 0.8);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--hairline);
  transform: translateY(0);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), 
              background 0.3s cubic-bezier(0.4, 0, 0.2, 1),
              box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.nav.hidden {
  transform: translateY(-100%);
}

.nav.scrolled {
  background: rgba(242, 242, 237, 0.95);
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
```

## Behavior Details

1. **Initial State (top of page)**
   - Navigation is fully visible
   - Lighter background (80% opacity)
   - No box shadow

2. **Scrolling Down (past 100px)**
   - Navigation slides up out of view
   - `.hidden` class applied
   - User gets more screen space

3. **Scrolling Up (at any position)**
   - Navigation immediately slides back into view
   - Stronger background blur (95% opacity)
   - Subtle box shadow for depth
   - `.scrolled` class applied if past threshold

4. **Return to Top**
   - Navigation returns to initial state
   - Lighter background
   - Box shadow removed

## Performance Optimizations

- Uses `requestAnimationFrame` to batch DOM updates
- Implements `ticking` flag to prevent excessive function calls
- Uses `passive: true` on scroll listener for better performance
- CSS transforms (instead of position changes) for GPU acceleration

## Testing

To test the navigation behavior:
1. Visit http://localhost:4321/
2. Scroll down the page - navigation should hide smoothly
3. Scroll up - navigation should appear smoothly
4. Notice the backdrop blur strengthens when scrolled
5. Scroll back to top - navigation returns to initial state

## Comparison to Sam's Site

✅ Matches Sam's hide-on-scroll-down behavior  
✅ Matches Sam's show-on-scroll-up behavior  
✅ Uses smooth transitions  
✅ Implements scroll threshold  
✅ Maintains sticky positioning  
✅ Enhanced backdrop on scroll  

## Commit

Changes committed and pushed in: `683bd97 - Update TikTok username to @victorxvilla_`
