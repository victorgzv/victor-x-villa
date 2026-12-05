import { webkit, chromium } from 'playwright';

async function testLiveCompact(browserType, browserName, guide, withDebug = false) {
  console.log(`\n=== Testing ${browserName} - ${guide}${withDebug ? ' WITH DEBUG' : ''} ===`);
  
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const urls = {
    'kohlanta': 'https://victorxvilla.netlify.app/guias/tailandia/guia-koh-lanta/',
    'ayutthaya': 'https://victorxvilla.netlify.app/guias/tailandia/excursion-ayutthaya-desde-bangkok/'
  };
  
  const url = urls[guide] + (withDebug ? '?debugfooter=1' : '');
  
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    
    // Scroll to step 4
    await page.evaluate(() => {
      const steps = document.querySelectorAll('.content h2[data-step]');
      const targetStep = steps[3] || steps[2];
      if (targetStep) {
        targetStep.scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    });
    
    await page.waitForTimeout(500);
    
    const footer = await page.locator('#mobile-progress');
    const isVisible = await footer.isVisible();
    console.log('✓ Footer visible:', isVisible);
    
    const footerText = await page.locator('#step-counter').textContent();
    console.log('✓ Footer text:', footerText);
    
    // Check compact design
    const footerBox = await footer.boundingBox();
    if (footerBox) {
      const viewportHeight = page.viewportSize().height;
      const footerBottom = footerBox.y + footerBox.height;
      const isAtBottom = Math.abs(footerBottom - viewportHeight) < 20;
      
      console.log('✓ Footer height:', Math.round(footerBox.height), 'px');
      console.log('✓ Footer bottom:', Math.round(footerBottom), '/ viewport:', viewportHeight);
      console.log('✓ Footer at viewport bottom:', isAtBottom);
    }
    
    // Check button
    const button = await page.locator('#next-step-btn');
    const buttonVisible = await button.isVisible();
    const buttonText = await button.textContent();
    console.log('✓ Button visible:', buttonVisible, '- Text:', buttonText?.trim());
    
    if (buttonVisible) {
      const buttonBox = await button.boundingBox();
      if (buttonBox) {
        const buttonBottom = buttonBox.y + buttonBox.height;
        const viewportHeight = page.viewportSize().height;
        const isFullyVisible = buttonBottom <= viewportHeight;
        console.log('✓ Button height:', Math.round(buttonBox.height), 'px');
        console.log('✓ Button fully visible:', isFullyVisible);
      }
    }
    
    // Check debug overlay if present
    if (withDebug) {
      const debugOverlay = await page.locator('#debug-footer-overlay');
      const debugVisible = await debugOverlay.isVisible();
      console.log('✓ Debug overlay visible:', debugVisible);
    }
    
    // Take screenshot
    const screenshotName = `live-compact-${guide}-${browserName.toLowerCase()}${withDebug ? '-debug' : ''}.png`;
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

async function runTests() {
  console.log('Testing live compact footer...\n');
  
  // Test Koh Lanta (original bug report)
  await testLiveCompact(webkit, 'WebKit', 'kohlanta', false);
  await testLiveCompact(webkit, 'WebKit', 'kohlanta', true); // With debug
  
  // Test Ayutthaya
  await testLiveCompact(webkit, 'WebKit', 'ayutthaya', false);
  
  // Test Chromium
  await testLiveCompact(chromium, 'Chromium', 'kohlanta', false);
  
  console.log('\n✅ All live compact footer tests completed!');
  console.log('All screenshots saved to /opt/cursor/artifacts/');
}

runTests().catch(console.error);
