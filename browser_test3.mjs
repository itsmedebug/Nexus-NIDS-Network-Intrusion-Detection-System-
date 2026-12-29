import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false });
const page = await browser.newPage();
await page.goto('http://localhost:5173/monitoring', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'browser_test_monitor_start.png' });

// Check mode selector
const modeButtons = await page.locator('button:has-text("Real"), button:has-text("Demo")').all();
console.log('Mode buttons count:', modeButtons.length);
for (const btn of modeButtons) {
    console.log('  Button text:', await btn.textContent());
}

// Click Real Mode
const realBtn = page.locator('button:has-text("Real")').first();
if (await realBtn.count() > 0) {
    await realBtn.click();
    console.log('Clicked Real Mode');
    await page.waitForTimeout(500);
}
await page.screenshot({ path: 'browser_test_real_mode.png' });

// Check interface dropdown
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

// Click Start
const startBtn = page.locator('button:has-text("Start")').first();
if (await startBtn.count() > 0) {
    await startBtn.click();
    console.log('Clicked Start');
    await page.waitForTimeout(12000);
}
await page.screenshot({ path: 'browser_test_capturing.png' });

// Check packet count
const pktElements = await page.locator('text=/\\d+\\s*(packets|flows)/i').all();
for (const el of pktElements) {
    console.log('Packet/flow counter:', await el.textContent());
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