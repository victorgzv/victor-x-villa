import { webkit, chromium } from 'playwright';

// Test both guides on live site
const guides = [
  { name: 'Koh Lanta', url: 'https://victorxvilla.netlify.app/guias/tailandia/guia-koh-lanta/' },
  { name: 'Visado Tailandia', url: 'https://victorxvilla.netlify.app/guias/tailandia/visado-tailandia-espanoles/' }
];

async function testLiveAcceptanceCriteria(browserType, browserName) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing LIVE site with ${browserName}`);
  console.log('='.repeat(60));
  
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  for (const guide of guides) {
    console.log(`\n--- Testing ${guide.name} (LIVE) ---`);
    
    const page = await context.newPage();
    
    try {
      await page.goto(guide.url, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(1000);
      
      const footer = page.locator('#mobile-progress');
      const wrapper = page.locator('#mobile-progress-wrapper');
      
      // CRITERION 1: Hidden at top
      console.log('\n✅ Criterion 1: Hidden at top of page');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(500);
      
      const isVisibleAtTop = await footer.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return styles.opacity !== '0' && styles.visibility !== 'hidden';
      });
      
      console.log(`  Result: ${!isVisibleAtTop ? 'PASS ✓' : 'FAIL ✗'} (hidden: ${!isVisibleAtTop})`);
      
      await page.screenshot({ 
        path: `/opt/cursor/artifacts/live-${browserName.toLowerCase()}-${guide.name.toLowerCase().replace(' ', '-')}-top.png`,
        fullPage: false
      });
      
      // CRITERION 2: Visible at step 3
      console.log('\n✅ Criterion 2: Visible at step 3');
      await page.evaluate(() => {
        const steps = document.querySelectorAll('.content h2[data-step]');
        if (steps[2]) steps[2].scrollIntoView({ behavior: 'instant', block: 'center' });
      });
      
      await page.waitForTimeout(500);
      
      const isVisibleAtStep3 = await footer.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return styles.opacity !== '0' && styles.visibility !== 'hidden';
      });
      
      const footerText = await page.locator('#step-counter').textContent();
      console.log(`  Result: ${isVisibleAtStep3 ? 'PASS ✓' : 'FAIL ✗'} (visible: ${isVisibleAtStep3}, text: ${footerText})`);
      
      await page.screenshot({ 
        path: `/opt/cursor/artifacts/live-${browserName.toLowerCase()}-${guide.name.toLowerCase().replace(' ', '-')}-step3.png`,
        fullPage: false
      });
      
      // CRITERION 3: Hidden during scrolling
      console.log('\n✅ Criterion 3: Hidden during scrolling');
      await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'instant' }));
      await page.waitForTimeout(50);
      
      const isHiddenDuringScroll = await footer.evaluate(el => el.classList.contains('scrolling'));
      await page.waitForTimeout(400);
      
      const isVisibleAfterScroll = await footer.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return styles.opacity !== '0' && !el.classList.contains('scrolling');
      });
      
      console.log(`  Result: ${isHiddenDuringScroll && isVisibleAfterScroll ? 'PASS ✓' : 'FAIL ✗'} (hidden during: ${isHiddenDuringScroll}, visible after: ${isVisibleAfterScroll})`);
      
      // CRITERION 4: Button works
      console.log('\n✅ Criterion 4: Next button works');
      const nextBtn = page.locator('#next-step-btn');
      const btnVisible = await nextBtn.isVisible();
      
      if (btnVisible) {
        await nextBtn.click();
        await page.waitForTimeout(1000);
        
        const isVisibleAfterBtn = await footer.evaluate(el => {
          const styles = window.getComputedStyle(el);
          return styles.opacity !== '0' && styles.visibility !== 'hidden';
        });
        
        console.log(`  Result: ${isVisibleAfterBtn ? 'PASS ✓' : 'FAIL ✗'} (visible after click: ${isVisibleAfterBtn})`);
      }
      
      // CRITERION 5: Hidden past last step
      console.log('\n✅ Criterion 5: Hidden past last step (FAQ)');
      await page.evaluate(() => {
        const faqHeading = Array.from(document.querySelectorAll('.content h2')).find(h => 
          h.textContent.includes('Preguntas frecuentes') || h.textContent.includes('Guías relacionadas')
        );
        
        if (faqHeading) {
          const rect = faqHeading.getBoundingClientRect();
          const absoluteTop = rect.top + window.scrollY;
          const triggerOffset = window.innerHeight * 0.4;
          const targetScroll = absoluteTop - triggerOffset + 10;
          window.scrollTo({ top: targetScroll, behavior: 'instant' });
        }
      });
      
      await page.waitForTimeout(500);
      
      const isHiddenAtEnd = await footer.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return styles.opacity === '0' || styles.visibility === 'hidden';
      });
      
      const afterHidden = await wrapper.evaluate(el => {
        const afterStyles = window.getComputedStyle(el, '::after');
        return afterStyles.getPropertyValue('opacity') === '0';
      });
      
      console.log(`  Result: ${isHiddenAtEnd && afterHidden ? 'PASS ✓' : 'FAIL ✗'} (footer hidden: ${isHiddenAtEnd}, ::after hidden: ${afterHidden})`);
      
      await page.screenshot({ 
        path: `/opt/cursor/artifacts/live-${browserName.toLowerCase()}-${guide.name.toLowerCase().replace(' ', '-')}-end.png`,
        fullPage: false
      });
      
      await page.close();
      
    } catch (error) {
      console.error(`  ✗ Error testing ${guide.name}:`, error.message);
      await page.close();
    }
  }
  
  await browser.close();
}

async function runLiveTests() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║          LIVE ACCEPTANCE CRITERIA TEST RESULTS            ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  
  await testLiveAcceptanceCriteria(webkit, 'WebKit');
  
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║                 ALL LIVE TESTS COMPLETED                   ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
}

runLiveTests().catch(console.error);
