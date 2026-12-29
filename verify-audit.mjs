import { chromium } from 'playwright';
import fs from 'fs';

const BASE_URL = 'http://127.0.0.1:5175';
const ROUTES = [
  '/',
  '/monitoring',
  '/datasets',
  '/detection',
  '/alerts',
  '/alerts/1',
  '/topology',
  '/models',
  '/reports',
  '/settings'
];

const RESULTS = {
  routes: {},
  sidebar: { links: [], collapsed: false },
  consoleErrors: [],
  summary: {}
};

async function audit() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  // Capture console errors
  page.on('console', msg => {
    if (msg.type() === 'error') {
      RESULTS.consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', error => {
    RESULTS.consoleErrors.push(error.message);
  });

  // Test all routes
  for (const route of ROUTES) {
    console.log(`Testing route: ${route}`);
    try {
      await page.goto(BASE_URL + route, { waitUntil: 'networkidle', timeout: 15000 });
      await page.waitForTimeout(3000);

      const title = await page.title();
      const hasContent = await page.locator('main, [role="main"], .space-y-6, .page-title, .page-header, [class*="metric-card"], .react-flow, table, canvas, svg.recharts-surface').count() > 0;
      const demoBadge = await page.locator('.demo-badge').count() > 0;

      const rootHTML = await page.locator('#root').innerHTML();
      console.log(`  Route ${route}: content=${hasContent}, title=${title}, root length=${rootHTML.length}`);

      RESULTS.routes[route] = {
        status: hasContent ? 'loaded' : 'empty',
        title,
        hasContent,
        demoBadge
      };
    } catch (e) {
      RESULTS.routes[route] = { status: 'error', error: e.message };
    }
  }

  // Test sidebar navigation
  console.log('Testing sidebar...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  const sidebarLinks = await page.locator('nav a, aside a').all();
  for (const link of sidebarLinks) {
    const href = await link.getAttribute('href');
    const text = await link.textContent();
    RESULTS.sidebar.links.push({ href, text: text?.trim() });
  }

  // Test sidebar collapse
  const collapseBtn = page.locator('button[aria-label*="collapse"], button[aria-label*="sidebar"]').first();
  if (await collapseBtn.count() > 0) {
    await collapseBtn.click();
    await page.waitForTimeout(300);
    RESULTS.sidebar.collapsed = true;
    await collapseBtn.click();
    await page.waitForTimeout(300);
  }

  await browser.close();
  return RESULTS;
}

audit().then(results => {
  console.log('\n=== VERIFICATION RESULTS ===\n');
  console.log(JSON.stringify(results, null, 2));

  // Summary
  console.log('\n=== SUMMARY ===\n');
  for (const [route, data] of Object.entries(results.routes)) {
    console.log(`${route}: ${data.status} - ${data.title}`);
  }
  console.log(`\nConsole errors: ${results.consoleErrors.length}`);
  results.consoleErrors.forEach(e => console.log(`  - ${e}`));

  // Save to file
  fs.writeFileSync('verify-results.json', JSON.stringify(results, null, 2));
  console.log('\nResults saved to verify-results.json');
}).catch(console.error);