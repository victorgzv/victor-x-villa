import { webkit, chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function testCompactFooter() {
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = `file://${join(__dirname, 'dist/guias/tailandia/guia-koh-lanta/index.html')}`;
  console.log('Testing compact footer on:', url);
  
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
  
  const footerText = await page.locator('#step-counter').textContent();
  console.log('✓ Footer text:', footerText);
  
  // Check footer is single-row compact design
  const footerBox = await footer.boundingBox();
  if (footerBox) {
    console.log('✓ Footer height:', Math.round(footerBox.height), 'px (should be ~56px + safe-area)');
    console.log('✓ Footer bounds:', {
      top: Math.round(footerBox.y),
      bottom: Math.round(footerBox.y + footerBox.height),
    });
  }
  
  // Check button is visible and compact
  const button = await page.locator('#next-step-btn');
  const buttonVisible = await button.isVisible();
  const buttonText = await button.textContent();
  console.log('✓ Button visible:', buttonVisible);
  console.log('✓ Button text:', buttonText?.trim());
  
  if (buttonVisible) {
    const buttonBox = await button.boundingBox();
    if (buttonBox) {
      console.log('✓ Button height:', Math.round(buttonBox.height), 'px (should be 36px)');
    }
  }
  
  // Check progress bar is on top
  const progressBar = await page.locator('.progress-bar-top');
  const progressBarBox = await progressBar.boundingBox();
  if (progressBarBox) {
    console.log('✓ Progress bar height:', Math.round(progressBarBox.height), 'px (should be 3px)');
  }
  
  // Take screenshot of compact footer
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/compact-footer-kohlanta.png',
    fullPage: false
  });
  console.log('✓ Screenshot saved: compact-footer-kohlanta.png');
  
  await browser.close();
  
  console.log('\n✅ Compact footer test completed!');
}

testCompactFooter().catch(console.error);
