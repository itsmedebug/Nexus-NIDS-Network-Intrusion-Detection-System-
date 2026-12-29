import { chromium } from 'playwright';
import fs from 'fs';

async function debugTest() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Capture console errors
  page.on('console', msg => {
    console.log(`Console ${msg.type()}: ${msg.text()}`);
  });

  page.on('pageerror', error => {
    console.log(`Page Error: ${error.message}`);
  });

  console.log('Navigating to http://127.0.0.1:5175/...');

  try {
    await page.goto('http://127.0.0.1:5175/', { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForTimeout(10000);

    console.log('Page title:', await page.title());

    const bodyHTML = await page.locator('body').innerHTML();
    console.log('Body HTML length:', bodyHTML.length);
    console.log('Body HTML preview:', bodyHTML.substring(0, 1000));

    const rootHTML = await page.locator('#root').innerHTML();
    console.log('Root HTML length:', rootHTML.length);
    console.log('Root HTML preview:', rootHTML.substring(0, 2000));

    // Check for specific elements
    const hasMain = await page.locator('main, [role="main"]').count();
    const hasSidebar = await page.locator('aside, nav').count();
    const hasHeader = await page.locator('header').count();

    console.log('Has main:', hasMain);
    console.log('Has sidebar:', hasSidebar);
    console.log('Has header:', hasHeader);

  } catch (e) {
    console.error('Error:', e.message);
  }

  await browser.close();
}

debugTest();