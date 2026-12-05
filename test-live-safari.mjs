import { chromium, webkit } from 'playwright';

async function testLiveViewport(browserType, browserName, viewportHeight, testName, guide) {
  console.log(`\n=== Testing ${browserName} at ${viewportHeight}px (${testName}) - ${guide} ===`);
  
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: viewportHeight },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const urls = {
    'ayutthaya': 'https://victorxvilla.netlify.app/guias/tailandia/excursion-ayutthaya-desde-bangkok/',
    'kohlanta': 'https://victorxvilla.netlify.app/guias/tailandia/guia-koh-lanta/'
  };
  
  const url = urls[guide];
  
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    
    // Scroll to step 3 or 4
    await page.evaluate(() => {
      const steps = document.querySelectorAll('.content h2[data-step]');
      const targetStep = steps[3] || steps[2];
      if (targetStep) {
        targetStep.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    });
    
    await page.waitForTimeout(500); // Wait for scroll to settle and footer to reappear
    
    const footer = await page.locator('#mobile-progress');
    const isVisible = await footer.isVisible();
    console.log('✓ Footer visible:', isVisible);
    
    const footerText = await page.locator('#step-counter').textContent();
    console.log('✓ Footer text:', footerText);
    
    // Check button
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
    
    // Check H2 position
    await page.evaluate(() => {
      const steps = document.querySelectorAll('.content h2[data-step]');
      steps.forEach((step, index) => {
        const rect = step.getBoundingClientRect();
        const triggerPoint = window.innerHeight * 0.4;
        if (rect.top <= triggerPoint && rect.top >= 0) {
          console.log(`Step ${index + 1} at top:${Math.round(rect.top)}px (40% threshold:${Math.round(triggerPoint)}px)`);
        }
      });
    });
    
    // Take screenshot
    const screenshotName = `live-${guide}-${browserName.toLowerCase()}-${viewportHeight}px-${testName}.png`;
    await page.screenshot({ 
      path: `/opt/cursor/artifacts/${screenshotName}`,
      fullPage: false
    });
    console.log('✓ Screenshot saved:', screenshotName);
    
    await browser.close();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await browser.close();
  }
}

async function runLiveTests() {
  console.log('Testing live site on Netlify...\n');
  
  // Test excursion-ayutthaya guide
  await testLiveViewport(webkit, 'WebKit', 844, 'collapsed', 'ayutthaya');
  await testLiveViewport(webkit, 'WebKit', 664, 'expanded', 'ayutthaya');
  
  // Test Koh Lanta guide (the one from the bug report)
  await testLiveViewport(webkit, 'WebKit', 844, 'collapsed', 'kohlanta');
  await testLiveViewport(webkit, 'WebKit', 664, 'expanded', 'kohlanta');
  
  // Test with Chromium
  await testLiveViewport(chromium, 'Chromium', 844, 'mobile', 'ayutthaya');
  
  console.log('\n✅ All live viewport tests completed!');
  console.log('All screenshots saved to /opt/cursor/artifacts/');
}

runLiveTests().catch(console.error);
