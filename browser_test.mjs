import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'browser_test_01_home.png' });

// Navigate to Live Monitoring
await page.click('a[href*="monitor"], a:has-text("Monitoring"), a:has-text("Live")').catch(()=>{});
await page.waitForTimeout(1000);
await page.screenshot({ path: 'browser_test_02_monitoring.png' });

await browser.close();
console.log('done');