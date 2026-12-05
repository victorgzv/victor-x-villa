import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function testScrollBehavior() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = `file://${join(__dirname, 'dist/guias/tailandia/excursion-ayutthaya-desde-bangkok/index.html')}`;
  console.log('Testing scroll behavior on:', url);
  
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  
  // Check initial state (before any scroll)
  const footer = await page.locator('#mobile-progress');
  const initialVisible = await footer.isVisible();
  const initialClasses = await footer.evaluate(el => el.className);
  console.log('✓ Initial state - Visible:', initialVisible);
  console.log('✓ Initial classes:', initialClasses);
  
  // Take screenshot at initial load
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/scroll-test-initial.png',
    fullPage: false
  });
  console.log('✓ Screenshot saved: scroll-test-initial.png');
  
  // Start scrolling
  console.log('\n--- Starting scroll ---');
  await page.evaluate(() => {
    window.scrollBy({ top: 500, behavior: 'smooth' });
  });
  
  // Check state mid-scroll (should be hidden)
  await page.waitForTimeout(100);
  const midScrollClasses = await footer.evaluate(el => el.className);
  const midScrollVisible = await footer.isVisible();
  console.log('✓ Mid-scroll (100ms) - Visible:', midScrollVisible);
  console.log('✓ Mid-scroll classes:', midScrollClasses);
  
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/scroll-test-mid-scroll.png',
    fullPage: false
  });
  console.log('✓ Screenshot saved: scroll-test-mid-scroll.png');
  
  // Wait for scroll to stop (500ms after scroll starts)
  console.log('\n--- Waiting for scroll to stop ---');
  await page.waitForTimeout(500);
  
  const afterScrollClasses = await footer.evaluate(el => el.className);
  const afterScrollVisible = await footer.isVisible();
  const footerText = await page.locator('#step-counter').textContent();
  console.log('✓ After scroll stopped (500ms) - Visible:', afterScrollVisible);
  console.log('✓ After scroll classes:', afterScrollClasses);
  console.log('✓ Footer text:', footerText);
  
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/scroll-test-after-stop.png',
    fullPage: false
  });
  console.log('✓ Screenshot saved: scroll-test-after-stop.png');
  
  // Test button click (programmatic scroll)
  console.log('\n--- Testing button click ---');
  await page.locator('#next-step-btn').click();
  await page.waitForTimeout(100);
  
  const afterButtonClasses = await footer.evaluate(el => el.className);
  console.log('✓ After button click - Classes:', afterButtonClasses);
  console.log('✓ Should NOT have scrolling class (programmatic scroll)');
  
  await page.waitForTimeout(600);
  const finalVisible = await footer.isVisible();
  const finalText = await page.locator('#step-counter').textContent();
  console.log('✓ After programmatic scroll - Visible:', finalVisible);
  console.log('✓ Final footer text:', finalText);
  
  await page.screenshot({ 
    path: '/opt/cursor/artifacts/scroll-test-after-button.png',
    fullPage: false
  });
  console.log('✓ Screenshot saved: scroll-test-after-button.png');
  
  await browser.close();
  
  console.log('\n✅ Scroll behavior test completed!');
}

testScrollBehavior().catch(console.error);
