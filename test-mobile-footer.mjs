import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function testMobileFooter() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  // Test local build
  const url = `file://${join(__dirname, 'dist/guias/tailandia/excursion-ayutthaya-desde-bangkok/index.html')}`;
  console.log('Testing URL:', url);
  
  await page.goto(url, { waitUntil: 'networkidle' });
  
  // Wait for step numbering script to run
  await page.waitForTimeout(500);
  
  // Check if mobile progress footer exists
  const footer = await page.locator('#mobile-progress');
  const isVisible = await footer.isVisible();
  console.log('Footer visible on load:', isVisible);
  
  // Check if it has the visible class
  const hasVisibleClass = await footer.evaluate(el => el.classList.contains('visible'));
  console.log('Has visible class:', hasVisibleClass);
  
  // Get footer text
  const footerText = await page.locator('#step-counter').textContent();
  console.log('Footer text:', footerText);
  
  // Take screenshot at page load
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/mobile-footer-load.png',
    fullPage: false
  });
  console.log('Screenshot saved: mobile-footer-load.png');
  
  // Scroll to first step
  await page.evaluate(() => {
    const firstStep = document.querySelector('.content h2[data-step]');
    if (firstStep) {
      firstStep.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  });
  
  await page.waitForTimeout(500);
  
  // Take screenshot at step 1
  const step1Text = await page.locator('#step-counter').textContent();
  console.log('At step 1, footer text:', step1Text);
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/mobile-footer-step1.png',
    fullPage: false
  });
  console.log('Screenshot saved: mobile-footer-step1.png');
  
  // Scroll to third step
  await page.evaluate(() => {
    const steps = document.querySelectorAll('.content h2[data-step]');
    if (steps[2]) {
      steps[2].scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  });
  
  await page.waitForTimeout(500);
  
  // Take screenshot at step 3
  const step3Text = await page.locator('#step-counter').textContent();
  console.log('At step 3, footer text:', step3Text);
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/mobile-footer-step3.png',
    fullPage: false
  });
  console.log('Screenshot saved: mobile-footer-step3.png');
  
  // Test desktop view
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  
  const footerVisibleDesktop = await footer.isVisible();
  console.log('Footer visible on desktop:', footerVisibleDesktop);
  
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/desktop-view.png',
    fullPage: false
  });
  console.log('Screenshot saved: desktop-view.png');
  
  await browser.close();
  
  console.log('\n✅ Test completed successfully!');
}

testMobileFooter().catch(console.error);
