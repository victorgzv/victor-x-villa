import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const baseUrl = 'http://localhost:4321';
const screenshotsDir = join(__dirname, 'screenshots');

async function takeScreenshots() {
  const browser = await chromium.launch();
  
  // Desktop screenshots
  const desktopPage = await browser.newPage({
    viewport: { width: 1440, height: 900 }
  });
  
  console.log('Taking desktop screenshots...');
  
  await desktopPage.goto(baseUrl);
  await desktopPage.screenshot({ path: join(screenshotsDir, '01-home-desktop.png'), fullPage: true });
  console.log('✓ Home desktop');
  
  await desktopPage.goto(`${baseUrl}/guias`);
  await desktopPage.screenshot({ path: join(screenshotsDir, '02-guias-index-desktop.png'), fullPage: true });
  console.log('✓ Guías index desktop');
  
  await desktopPage.goto(`${baseUrl}/guias/tailandia/ejemplo-visado-turista`);
  await desktopPage.screenshot({ path: join(screenshotsDir, '03-guide-page-desktop.png'), fullPage: true });
  console.log('✓ Guide page desktop');
  
  await desktopPage.goto(`${baseUrl}/admin`);
  await desktopPage.waitForTimeout(1000);
  await desktopPage.screenshot({ path: join(screenshotsDir, '04-admin-desktop.png'), fullPage: true });
  console.log('✓ Admin page desktop');
  
  await desktopPage.close();
  
  // Mobile screenshots
  const mobilePage = await browser.newPage({
    viewport: { width: 390, height: 844 }
  });
  
  console.log('Taking mobile screenshots...');
  
  await mobilePage.goto(baseUrl);
  await mobilePage.screenshot({ path: join(screenshotsDir, '05-home-mobile.png'), fullPage: true });
  console.log('✓ Home mobile');
  
  await mobilePage.goto(`${baseUrl}/guias`);
  await mobilePage.screenshot({ path: join(screenshotsDir, '06-guias-index-mobile.png'), fullPage: true });
  console.log('✓ Guías index mobile');
  
  await mobilePage.goto(`${baseUrl}/guias/tailandia/ejemplo-visado-turista`);
  await mobilePage.screenshot({ path: join(screenshotsDir, '07-guide-page-mobile.png'), fullPage: true });
  console.log('✓ Guide page mobile (390px)');
  
  await mobilePage.close();
  
  await browser.close();
  
  console.log('\n✓ All screenshots saved to ./screenshots/');
}

takeScreenshots().catch(console.error);
