import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:5173/monitoring', { waitUntil: 'networkidle' });

// Click Real Mode
const realDiv = page.locator('div.cursor-pointer').filter({ hasText: 'Real Mode' }).first();
if (await realDiv.count() > 0) {
    await realDiv.click();
    console.log('Clicked Real Mode div');
    await page.waitForTimeout(500);
}

// Select Wi-Fi adapter - the FD225888... one
const select = page.locator('select').first();
if (await select.count() > 0) {
    await select.selectOption({ label: 'Adapter (FD225888...) [Dynamic]' });
    console.log('Selected Wi-Fi adapter');
    await page.waitForTimeout(500);
}

// Check if Start button is now enabled
const startBtn = page.locator('button:has-text("Start Real")').first();
if (await startBtn.count() > 0) {
    const disabled = await startBtn.getAttribute('disabled');
    console.log('Start button disabled:', disabled);
    if (!disabled) {
        await startBtn.click();
        console.log('Clicked Start Real');
        await page.waitForTimeout(15000);
    }
}

await page.screenshot({ path: 'browser_test_capturing.png' });

// Check packet count
const pktElements = await page.locator('text=/\\d+\\s*(packets|flows|bytes)/i').all();
for (const el of pktElements) {
    console.log('Counter:', await el.textContent());
}

// Check table rows
const rows = await page.locator('tbody tr').all();
console.log('Table rows:', rows.length);
for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const cells = await rows[i].locator('td').all();
    const cellTexts = [];
    for (const cell of cells) {
        cellTexts.push(await cell.textContent());
    }
    console.log('  Row', i, ':', cellTexts.join(' | '));
}

// Click Stop
const stopBtn = page.locator('button:has-text("Stop")').first();
if (await stopBtn.count() > 0) {
    await stopBtn.click();
    console.log('Clicked Stop');
    await page.waitForTimeout(2000);
}
await page.screenshot({ path: 'browser_test_stopped.png' });

await browser.close();
console.log('done');