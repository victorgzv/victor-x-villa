#!/usr/bin/env node
/**
 * Take screenshots of the search UI with mock reels
 */

import { chromium } from '@playwright/test';

async function takeScreenshots() {
  const browser = await chromium.launch();
  
  // Desktop screenshot
  const desktopPage = await browser.newPage({
    viewport: { width: 1280, height: 720 }
  });
  
  await desktopPage.goto('http://localhost:4321/guias/');
  
  // Wait for page to load
  await desktopPage.waitForSelector('#search-container', { timeout: 10000 });
  
  // Trigger search input to load search
  await desktopPage.locator('#search-container').hover();
  await desktopPage.waitForTimeout(2000);
  
  // Type search query
  const searchInput = await desktopPage.waitForSelector('input[type="search"]', { timeout: 5000 });
  await searchInput.fill('playas');
  await desktopPage.waitForTimeout(1000);
  
  // Take screenshot
  await desktopPage.screenshot({ 
    path: '/opt/cursor/artifacts/search-desktop.png',
    fullPage: true
  });
  
  console.log('✅ Desktop screenshot saved');
  
  // Mobile screenshot
  const mobilePage = await browser.newPage({
    viewport: { width: 375, height: 667 }
  });
  
  await mobilePage.goto('http://localhost:4321/guias/');
  
  // Wait for page to load
  await mobilePage.waitForSelector('#search-container', { timeout: 10000 });
  
  // Trigger search input to load search
  await mobilePage.locator('#search-container').hover();
  await mobilePage.waitForTimeout(2000);
  
  // Type search query
  const mobileSearchInput = await mobilePage.waitForSelector('input[type="search"]', { timeout: 5000 });
  await mobileSearchInput.fill('playas');
  await mobilePage.waitForTimeout(1000);
  
  // Take screenshot
  await mobilePage.screenshot({ 
    path: '/opt/cursor/artifacts/search-mobile.png',
    fullPage: true
  });
  
  console.log('✅ Mobile screenshot saved');
  
  await browser.close();
}

takeScreenshots().catch(console.error);
