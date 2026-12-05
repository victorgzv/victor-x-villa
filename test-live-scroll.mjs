import { chromium } from 'playwright';

async function testLiveScroll() {
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = 'https://victorxvilla.netlify.app/guias/tailandia/excursion-ayutthaya-desde-bangkok/';
  console.log('Testing live scroll behavior:', url);
  
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    
    // Check initial state (before any scroll)
    const footer = await page.locator('#mobile-progress');
    const initialVisible = await footer.isVisible();
    const initialClasses = await footer.evaluate(el => el.className);
    console.log('✓ Initial state - Visible:', initialVisible);
    console.log('✓ Initial classes:', initialClasses);
    
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-scroll-initial.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-scroll-initial.png');
    
    // Start scrolling
    console.log('\n--- Starting scroll ---');
    await page.evaluate(() => {
      window.scrollBy({ top: 500, behavior: 'smooth' });
    });
    
    // Check state mid-scroll (should be hidden)
    await page.waitForTimeout(150);
    const midScrollClasses = await footer.evaluate(el => el.className);
    const hasScrollingClass = midScrollClasses.includes('scrolling');
    console.log('✓ Mid-scroll (150ms) - Classes:', midScrollClasses);
    console.log('✓ Has "scrolling" class:', hasScrollingClass);
    
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-scroll-mid-scroll.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-scroll-mid-scroll.png (footer should be hidden)');
    
    // Wait for scroll to stop
    console.log('\n--- Waiting for scroll to stop ---');
    await page.waitForTimeout(500);
    
    const afterScrollClasses = await footer.evaluate(el => el.className);
    const afterScrollVisible = await footer.isVisible();
    const footerText = await page.locator('#step-counter').textContent();
    const noScrollingClass = !afterScrollClasses.includes('scrolling');
    console.log('✓ After scroll stopped (500ms) - Visible:', afterScrollVisible);
    console.log('✓ After scroll classes:', afterScrollClasses);
    console.log('✓ No "scrolling" class:', noScrollingClass);
    console.log('✓ Footer text:', footerText);
    
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-scroll-after-stop.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-scroll-after-stop.png (footer should be visible)');
    
    // Test multiple scrolls
    console.log('\n--- Testing rapid scrolls ---');
    await page.evaluate(() => {
      window.scrollBy({ top: 300, behavior: 'smooth' });
    });
    await page.waitForTimeout(100);
    
    const rapidScrollClasses = await footer.evaluate(el => el.className);
    console.log('✓ During rapid scroll - Has scrolling class:', rapidScrollClasses.includes('scrolling'));
    
    await page.waitForTimeout(500);
    const afterRapidVisible = await footer.isVisible();
    const afterRapidText = await page.locator('#step-counter').textContent();
    console.log('✓ After rapid scroll stopped - Visible:', afterRapidVisible);
    console.log('✓ Footer updated to:', afterRapidText);
    
    // Test button click
    console.log('\n--- Testing "Siguiente paso" button ---');
    const buttonVisible = await page.locator('#next-step-btn').isVisible();
    console.log('✓ Button visible:', buttonVisible);
    
    if (buttonVisible) {
      await page.locator('#next-step-btn').click();
      await page.waitForTimeout(100);
      
      const afterButtonClasses = await footer.evaluate(el => el.className);
      const noScrollingAfterButton = !afterButtonClasses.includes('scrolling');
      console.log('✓ After button click - No scrolling class (programmatic):', noScrollingAfterButton);
      
      await page.waitForTimeout(700);
      const finalVisible = await footer.isVisible();
      const finalText = await page.locator('#step-counter').textContent();
      console.log('✓ After button scroll complete - Visible:', finalVisible);
      console.log('✓ Footer text:', finalText);
      
      await page.screenshot({ 
        path: '/opt/cursor/artifacts/live-scroll-after-button.png',
        fullPage: false
      });
      console.log('✓ Screenshot saved: live-scroll-after-button.png');
    }
    
    await browser.close();
    
    console.log('\n✅ Live scroll behavior test completed successfully!');
    console.log('All screenshots saved to /opt/cursor/artifacts/');
  } catch (error) {
    console.error('❌ Error:', error.message);
    await browser.close();
    throw error;
  }
}

testLiveScroll().catch(console.error);
