import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:5173', { waitUntil: 'networkidle' });

// Navigate to Live Monitoring
const monitorLink = page.locator('a:has-text("Live"), a[href*="/monitor"], a:has-text("Monitoring")').first();
await monitorLink.click();
await page.waitForTimeout(1000);
await page.screenshot({ path: 'browser_test_03_live.png' });

// Switch to Real Mode
const realModeBtn = page.locator('button:has-text("Real"), button:has-text("Real Mode"), [role="radio"]:has-text("Real")').first();
if (await realModeBtn.count() > 0) {
    await realModeBtn.click();
    await page.waitForTimeout(500);
}

// Select Wi-Fi adapter
const adapterSelect = page.locator('select').first();
if (await adapterSelect.count() > 0) {
    const options = await adapterSelect.locator('option').all();
    for (const opt of options) {
        const text = await opt.textContent();
        if (text && (text.includes('Wi-Fi') || text.includes('Realtek RTL8852BE'))) {
            await adapterSelect.selectOption({ label: text });
            break;
        }
    }
    await page.waitForTimeout(500);
}

// Click Start
const startBtn = page.locator('button:has-text("Start"), button:has-text("Start Capture"), button:has-text("Begin")').first();
if (await startBtn.count() > 0) {
    await startBtn.click();
    await page.waitForTimeout(500);
}

// Wait for capture
await page.waitForTimeout(10000);

// Check packet count
const packetCount = page.locator('text=/packet.*count/i, text=/packets/i').first();
if (await packetCount.count() > 0) {
    console.log('Packet counter visible:', await packetCount.textContent());
}

// Screenshot during capture
await page.screenshot({ path: 'browser_test_04_capturing.png' });

// Click Stop
const stopBtn = page.locator('button:has-text("Stop"), button:has-text("Stop Capture")').first();
if (await stopBtn.count() > 0) {
    await stopBtn.click();
    await page.waitForTimeout(2000);
}

// Screenshot after stop
await page.screenshot({ path: 'browser_test_05_stopped.png' });

await browser.close();
console.log('done');