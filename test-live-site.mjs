import { chromium } from 'playwright';

async function testLiveSite() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = 'https://victorxvilla.netlify.app/guias/tailandia/excursion-ayutthaya-desde-bangkok/';
  console.log('Testing live URL:', url);
  
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    
    // Wait for step numbering script to run
    await page.waitForTimeout(1000);
    
    // Check if mobile progress footer exists
    const footer = await page.locator('#mobile-progress');
    const isVisible = await footer.isVisible();
    console.log('✓ Footer visible on load:', isVisible);
    
    // Check if it has the visible class
    const hasVisibleClass = await footer.evaluate(el => el.classList.contains('visible'));
    console.log('✓ Has visible class:', hasVisibleClass);
    
    // Get footer text
    const footerText = await page.locator('#step-counter').textContent();
    console.log('✓ Footer text:', footerText);
    
    // Take screenshot at page load
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-mobile-footer-load.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-mobile-footer-load.png');
    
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
    console.log('✓ At step 1, footer text:', step1Text);
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-mobile-footer-step1.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-mobile-footer-step1.png');
    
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
    console.log('✓ At step 3, footer text:', step3Text);
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-mobile-footer-step3.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-mobile-footer-step3.png');
    
    // Verify step numbers are visible in content
    const stepBadges = await page.locator('.content h2[data-step]').count();
    console.log('✓ Step badges found:', stepBadges);
    
    await browser.close();
    
    console.log('\n✅ Live site test completed successfully!');
    console.log('All screenshots saved to /opt/cursor/artifacts/');
  } catch (error) {
    console.error('❌ Error testing live site:', error.message);
    await browser.close();
    throw error;
  }
}

testLiveSite().catch(console.error);
