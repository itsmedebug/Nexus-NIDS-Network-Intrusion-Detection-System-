import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:5173/monitoring', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'browser_test_monitor_start.png' });

// Check mode selector - it's clickable divs with onClick
const modeDivs = await page.locator('div[role="button"], div.cursor-pointer').all();
console.log('Clickable divs count:', modeDivs.length);
for (const div of modeDivs) {
    const text = await div.textContent();
    if (text && (text.includes('Demo') || text.includes('Real'))) {
        console.log('  Found mode div:', text.trim().substring(0, 50));
    }
}

// Click Real Mode using the clickable div
const realDiv = page.locator('div.cursor-pointer').filter({ hasText: 'Real Mode' }).first();
if (await realDiv.count() > 0) {
    await realDiv.click();
    console.log('Clicked Real Mode div');
    await page.waitForTimeout(500);
}
await page.screenshot({ path: 'browser_test_real_mode.png' });

// Check interface dropdown - it's a Select component
const select = page.locator('select').first();
if (await select.count() > 0) {
    const options = await select.locator('option').all();
    console.log('Interface options:');
    for (const opt of options) {
        const text = await opt.textContent();
        const val = await opt.getAttribute('value');
        console.log('  ', val, '->', text);
    }
    // Select Wi-Fi
    for (const opt of options) {
        const text = await opt.textContent();
        if (text && text.includes('Wi-Fi')) {
            await select.selectOption({ label: text });
            console.log('Selected:', text);
            break;
        }
    }
    await page.waitForTimeout(500);
}
await page.screenshot({ path: 'browser_test_iface_selected.png' });

// Click Start - it's a button with "Start" text
const startBtn = page.locator('button:has-text("Start Real")').first();
if (await startBtn.count() > 0) {
    await startBtn.click();
    console.log('Clicked Start Real');
    await page.waitForTimeout(15000);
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