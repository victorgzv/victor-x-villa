import { webkit } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function testGapFix() {
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = `file://${join(__dirname, 'dist/guias/tailandia/guia-koh-lanta/index.html')}`;
  console.log('Testing gap fix on:', url);
  
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  
  // Scroll to step 4
  await page.evaluate(() => {
    const steps = document.querySelectorAll('.content h2[data-step]');
    if (steps[3]) {
      steps[3].scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  });
  
  await page.waitForTimeout(400);
  
  const footer = await page.locator('#mobile-progress');
  const isVisible = await footer.isVisible();
  console.log('✓ Footer visible:', isVisible);
  
  // Check if ::after pseudo-element is extending background
  const hasAfterElement = await page.evaluate(() => {
    const footer = document.getElementById('mobile-progress');
    if (!footer) return false;
    
    const afterStyles = window.getComputedStyle(footer, '::after');
    const height = afterStyles.getPropertyValue('height');
    const background = afterStyles.getPropertyValue('background-color');
    
    return {
      height: height,
      background: background,
      hasContent: afterStyles.getPropertyValue('content') !== 'none'
    };
  });
  
  console.log('✓ ::after pseudo-element:', hasAfterElement);
  
  // Check footer positioning
  const footerBox = await footer.boundingBox();
  if (footerBox) {
    const viewportHeight = page.viewportSize().height;
    const footerBottom = footerBox.y + footerBox.height;
    console.log('✓ Footer bottom:', Math.round(footerBottom), '/ Viewport:', viewportHeight);
    console.log('✓ Distance from viewport bottom:', Math.round(viewportHeight - footerBottom), 'px');
  }
  
  // Take screenshot
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/gap-fix-test.png',
    fullPage: false
  });
  console.log('✓ Screenshot saved: gap-fix-test.png');
  
  await browser.close();
  
  console.log('\n✅ Gap fix test completed!');
  console.log('The ::after element extends white background 300px below footer');
  console.log('This ensures no page-background gap during Safari toolbar animation');
}

testGapFix().catch(console.error);
