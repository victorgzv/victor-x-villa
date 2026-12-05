import { chromium, webkit } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function testViewport(browserType, browserName, viewportHeight, testName) {
  console.log(`\n=== Testing ${browserName} at ${viewportHeight}px height (${testName}) ===`);
  
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: viewportHeight },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = `file://${join(__dirname, 'dist/guias/tailandia/excursion-ayutthaya-desde-bangkok/index.html')}`;
  
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  
  // Scroll to step 3
  await page.evaluate(() => {
    const steps = document.querySelectorAll('.content h2[data-step]');
    if (steps[2]) {
      steps[2].scrollIntoView({ behavior: 'instant', block: 'center' });
    }
  });
  
  await page.waitForTimeout(400); // Wait for scroll to settle and footer to reappear
  
  const footer = await page.locator('#mobile-progress');
  const isVisible = await footer.isVisible();
  console.log('✓ Footer visible:', isVisible);
  
  // Get footer text
  const footerText = await page.locator('#step-counter').textContent();
  console.log('✓ Footer text:', footerText);
  
  // Check button visibility and bounds
  const button = await page.locator('#next-step-btn');
  const buttonVisible = await button.isVisible();
  console.log('✓ Button visible:', buttonVisible);
  
  if (buttonVisible) {
    const buttonBox = await button.boundingBox();
    const viewportSize = page.viewportSize();
    
    if (buttonBox && viewportSize) {
      const buttonBottom = buttonBox.y + buttonBox.height;
      const isFullyInViewport = buttonBottom <= viewportSize.height;
      const clippedAmount = buttonBottom > viewportSize.height ? buttonBottom - viewportSize.height : 0;
      
      console.log('✓ Button bounds:', {
        top: Math.round(buttonBox.y),
        bottom: Math.round(buttonBottom),
        height: Math.round(buttonBox.height),
        viewportHeight: viewportSize.height
      });
      console.log('✓ Button fully in viewport:', isFullyInViewport);
      if (clippedAmount > 0) {
        console.log('⚠️  Button clipped by:', Math.round(clippedAmount), 'px');
      }
    }
  }
  
  // Get footer bounds
  const footerBox = await footer.boundingBox();
  if (footerBox) {
    console.log('✓ Footer bounds:', {
      top: Math.round(footerBox.y),
      bottom: Math.round(footerBox.y + footerBox.height),
      height: Math.round(footerBox.height)
    });
  }
  
  // Take screenshot
  const screenshotName = `${browserName.toLowerCase()}-${viewportHeight}px-${testName}.png`;
  await page.screenshot({ 
    path: `/opt/cursor/artifacts/${screenshotName}`,
    fullPage: false
  });
  console.log('✓ Screenshot saved:', screenshotName);
  
  await browser.close();
  
  return { isVisible, footerText, buttonVisible };
}

async function runTests() {
  const url = `file://${join(__dirname, 'dist/guias/tailandia/excursion-ayutthaya-desde-bangkok/index.html')}`;
  console.log('Testing URL:', url);
  
  // Test WebKit (Safari) with both viewport heights
  await testViewport(webkit, 'WebKit', 844, 'collapsed-toolbar');
  await testViewport(webkit, 'WebKit', 664, 'expanded-toolbar');
  
  // Test Chromium mobile
  await testViewport(chromium, 'Chromium', 844, 'mobile');
  
  console.log('\n✅ All viewport tests completed!');
}

runTests().catch(console.error);
