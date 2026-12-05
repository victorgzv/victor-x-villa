import { webkit, chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Test both guides
const guides = [
  { name: 'Koh Lanta', path: 'dist/guias/tailandia/guia-koh-lanta/index.html' },
  { name: 'Visado Tailandia', path: 'dist/guias/tailandia/visado-tailandia-espanoles/index.html' }
];

async function testAcceptanceCriteria(browserType, browserName) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Testing with ${browserName}`);
  console.log('='.repeat(60));
  
  const browser = await browserType.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    deviceScaleFactor: 3,
  });

  for (const guide of guides) {
    console.log(`\n--- Testing ${guide.name} ---`);
    
    const page = await context.newPage();
    const url = `file://${join(__dirname, guide.path)}`;
    
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    
    const footer = page.locator('#mobile-progress');
    const wrapper = page.locator('#mobile-progress-wrapper');
    
    // ========================================
    // CRITERION 1: Hidden before step 1
    // ========================================
    console.log('\n✓ Criterion 1: Hidden at top of page (before step 1)');
    
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    
    const isVisibleAtTop = await footer.evaluate(el => {
      const styles = window.getComputedStyle(el);
      return styles.opacity !== '0' && styles.visibility !== 'hidden';
    });
    
    const wrapperHiddenAtTop = await wrapper.evaluate(el => {
      return el.classList.contains('hidden');
    });
    
    console.log(`  - Footer visible at top: ${isVisibleAtTop} (should be false)`);
    console.log(`  - Wrapper has .hidden class: ${wrapperHiddenAtTop} (should be true)`);
    console.log(`  ✅ Criterion 1: ${!isVisibleAtTop && wrapperHiddenAtTop ? 'PASS' : 'FAIL'}`);
    
    await page.screenshot({ 
      path: `/opt/cursor/artifacts/${browserName.toLowerCase()}-${guide.name.toLowerCase().replace(' ', '-')}-top.png`,
      fullPage: false
    });
    
    // ========================================
    // CRITERION 2: Visible from step 1 to end of last step
    // ========================================
    console.log('\n✓ Criterion 2: Visible at step 3 (after scrolling stops)');
    
    await page.evaluate(() => {
      const steps = document.querySelectorAll('.content h2[data-step]');
      if (steps[2]) {
        steps[2].scrollIntoView({ behavior: 'instant', block: 'center' });
      }
    });
    
    await page.waitForTimeout(500);
    
    const isVisibleAtStep3 = await footer.evaluate(el => {
      const styles = window.getComputedStyle(el);
      return styles.opacity !== '0' && styles.visibility !== 'hidden';
    });
    
    const wrapperNotHiddenAtStep3 = await wrapper.evaluate(el => {
      return !el.classList.contains('hidden');
    });
    
    const footerText = await page.locator('#step-counter').textContent();
    
    console.log(`  - Footer visible at step 3: ${isVisibleAtStep3} (should be true)`);
    console.log(`  - Wrapper has .hidden class: ${!wrapperNotHiddenAtStep3} (should be false)`);
    console.log(`  - Footer text: ${footerText}`);
    console.log(`  ✅ Criterion 2: ${isVisibleAtStep3 && wrapperNotHiddenAtStep3 ? 'PASS' : 'FAIL'}`);
    
    await page.screenshot({ 
      path: `/opt/cursor/artifacts/${browserName.toLowerCase()}-${guide.name.toLowerCase().replace(' ', '-')}-step3.png`,
      fullPage: false
    });
    
    // ========================================
    // CRITERION 3: Hidden during active scrolling
    // ========================================
    console.log('\n✓ Criterion 3: Hidden during active scrolling');
    
    // Start scrolling
    await page.evaluate(() => {
      window.scrollBy({ top: 200, behavior: 'instant' });
    });
    
    await page.waitForTimeout(50); // Check immediately during scroll
    
    const isHiddenDuringScroll = await footer.evaluate(el => {
      return el.classList.contains('scrolling');
    });
    
    console.log(`  - Footer has .scrolling class during scroll: ${isHiddenDuringScroll} (should be true)`);
    
    // Wait for scroll to stop and footer to reappear
    await page.waitForTimeout(400);
    
    const isVisibleAfterScroll = await footer.evaluate(el => {
      const styles = window.getComputedStyle(el);
      return styles.opacity !== '0' && styles.visibility !== 'hidden' && !el.classList.contains('scrolling');
    });
    
    console.log(`  - Footer visible after scroll stops: ${isVisibleAfterScroll} (should be true)`);
    console.log(`  ✅ Criterion 3: ${isHiddenDuringScroll && isVisibleAfterScroll ? 'PASS' : 'FAIL'}`);
    
    // ========================================
    // CRITERION 4: Button works, footer reappears after smooth scroll
    // ========================================
    console.log('\n✓ Criterion 4: Next button works, footer reappears');
    
    const nextBtn = page.locator('#next-step-btn');
    const btnVisible = await nextBtn.isVisible();
    console.log(`  - Next button visible: ${btnVisible} (should be true)`);
    
    if (btnVisible) {
      await nextBtn.click();
      await page.waitForTimeout(1000); // Wait for smooth scroll to complete
      
      const isVisibleAfterBtnClick = await footer.evaluate(el => {
        const styles = window.getComputedStyle(el);
        return styles.opacity !== '0' && styles.visibility !== 'hidden';
      });
      
      const newFooterText = await page.locator('#step-counter').textContent();
      console.log(`  - Footer visible after button click: ${isVisibleAfterBtnClick} (should be true)`);
      console.log(`  - Footer text updated: ${newFooterText}`);
      console.log(`  ✅ Criterion 4: ${isVisibleAfterBtnClick ? 'PASS' : 'FAIL'}`);
    }
    
    // ========================================
    // CRITERION 5: Hidden past last step (FAQ section)
    // ========================================
    console.log('\n✓ Criterion 5: Hidden past last step (at FAQ)');
    
    // Scroll to FAQ heading and position it at ~40% from top (the trigger point)
    await page.evaluate(() => {
      const faqHeading = Array.from(document.querySelectorAll('.content h2')).find(h => 
        h.textContent.includes('Preguntas frecuentes') || h.textContent.includes('Guías relacionadas')
      );
      
      if (faqHeading) {
        // Get the absolute position and scroll so FAQ is at 40% from top
        const rect = faqHeading.getBoundingClientRect();
        const absoluteTop = rect.top + window.scrollY;
        const triggerOffset = window.innerHeight * 0.4;
        const targetScroll = absoluteTop - triggerOffset + 10; // +10 to ensure it passes
        window.scrollTo({ top: targetScroll, behavior: 'instant' });
      } else {
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' });
      }
    });
    
    await page.waitForTimeout(500);
    
    const isHiddenAtEnd = await footer.evaluate(el => {
      const styles = window.getComputedStyle(el);
      return styles.opacity === '0' || styles.visibility === 'hidden';
    });
    
    const wrapperHiddenAtEnd = await wrapper.evaluate(el => {
      return el.classList.contains('hidden');
    });
    
    const afterExtensionHidden = await wrapper.evaluate(el => {
      const afterStyles = window.getComputedStyle(el, '::after');
      return afterStyles.getPropertyValue('opacity') === '0';
    });
    
    console.log(`  - Footer hidden at FAQ: ${isHiddenAtEnd} (should be true)`);
    console.log(`  - Wrapper has .hidden class: ${wrapperHiddenAtEnd} (should be true)`);
    console.log(`  - ::after extension hidden: ${afterExtensionHidden} (should be true)`);
    console.log(`  ✅ Criterion 5: ${isHiddenAtEnd && wrapperHiddenAtEnd && afterExtensionHidden ? 'PASS' : 'FAIL'}`);
    
    await page.screenshot({ 
      path: `/opt/cursor/artifacts/${browserName.toLowerCase()}-${guide.name.toLowerCase().replace(' ', '-')}-end.png`,
      fullPage: false
    });
    
    // ========================================
    // Extra: Check no white block when hidden
    // ========================================
    console.log('\n✓ Extra: No white block at bottom when hidden');
    
    // Scroll back to top where footer is hidden
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(500);
    
    const afterVisibleAtTop = await wrapper.evaluate(el => {
      const afterStyles = window.getComputedStyle(el, '::after');
      return afterStyles.getPropertyValue('opacity') !== '0';
    });
    
    console.log(`  - ::after visible at top (should be false): ${afterVisibleAtTop}`);
    console.log(`  ✅ No white block: ${!afterVisibleAtTop ? 'PASS' : 'FAIL'}`);
    
    await page.close();
  }
  
  await browser.close();
}

async function runAllTests() {
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║   ACCEPTANCE CRITERIA TEST - Mobile Step Progress Footer   ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  
  await testAcceptanceCriteria(webkit, 'WebKit-iPhone');
  await testAcceptanceCriteria(chromium, 'Chromium-Mobile');
  
  console.log('\n╔════════════════════════════════════════════════════════════╗');
  console.log('║                    ALL TESTS COMPLETED                     ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');
}

runAllTests().catch(console.error);
