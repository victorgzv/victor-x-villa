import { webkit } from 'playwright';

async function testLiveGapFix() {
  const browser = await webkit.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  const page = await context.newPage();
  
  const url = 'https://victorxvilla.netlify.app/guias/tailandia/guia-koh-lanta/';
  console.log('Testing live gap fix:', url);
  
  try {
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(1000);
    
    // Scroll to step 4
    await page.evaluate(() => {
      const steps = document.querySelectorAll('.content h2[data-step]');
      if (steps[3]) {
        steps[3].scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    });
    
    await page.waitForTimeout(500);
    
    const footer = await page.locator('#mobile-progress');
    const isVisible = await footer.isVisible();
    console.log('✓ Footer visible:', isVisible);
    
    const footerText = await page.locator('#step-counter').textContent();
    console.log('✓ Footer text:', footerText);
    
    // Check ::after element extends background
    const afterElement = await page.evaluate(() => {
      const footer = document.getElementById('mobile-progress');
      if (!footer) return null;
      
      const afterStyles = window.getComputedStyle(footer, '::after');
      return {
        height: afterStyles.getPropertyValue('height'),
        background: afterStyles.getPropertyValue('background-color'),
        position: afterStyles.getPropertyValue('position'),
        top: afterStyles.getPropertyValue('top')
      };
    });
    
    console.log('✓ ::after element:', afterElement);
    
    // Check footer is flush with viewport bottom
    const footerBox = await footer.boundingBox();
    if (footerBox) {
      const viewportHeight = page.viewportSize().height;
      const footerBottom = footerBox.y + footerBox.height;
      const gapSize = viewportHeight - footerBottom;
      
      console.log('✓ Footer bounds:', {
        top: Math.round(footerBox.y),
        bottom: Math.round(footerBottom),
        height: Math.round(footerBox.height)
      });
      console.log('✓ Viewport height:', viewportHeight);
      console.log('✓ Gap below footer:', Math.round(gapSize), 'px');
      console.log('✓ Footer flush with bottom:', gapSize === 0 ? 'YES ✓' : 'NO (gap exists)');
    }
    
    // Take screenshots
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-gap-fix-kohlanta.png',
      fullPage: false
    });
    console.log('✓ Screenshot saved: live-gap-fix-kohlanta.png');
    
    // Test with debug flag
    await page.goto(url + '?debugfooter=1', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    
    await page.evaluate(() => {
      const steps = document.querySelectorAll('.content h2[data-step]');
      if (steps[3]) {
        steps[3].scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    });
    
    await page.waitForTimeout(500);
    
    await page.screenshot({ 
      path: '/opt/cursor/artifacts/live-gap-fix-debug.png',
      fullPage: false
    });
    console.log('✓ Screenshot with debug overlay: live-gap-fix-debug.png');
    
    await browser.close();
    
    console.log('\n✅ Live gap fix test completed!');
    console.log('Footer should be flush against screen bottom with extended white background');
  } catch (error) {
    console.error('❌ Error:', error.message);
    await browser.close();
  }
}

testLiveGapFix().catch(console.error);
