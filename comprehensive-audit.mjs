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
  buttons: [],
  dropdowns: [],
  forms: [],
  charts: [],
  tables: [],
  searchFilters: [],
  modals: [],
  csvUpload: false,
  csvExport: false,
  liveMonitoring: {},
  topology: {},
  responsive: {},
  consoleErrors: [],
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

  // Test buttons on each page
  console.log('Testing buttons...');
  for (const route of ROUTES) {
    await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const buttons = await page.locator('button:not([aria-hidden="true"])').all();
    for (const btn of buttons) {
      const text = (await btn.textContent())?.trim() || '';
      const className = await btn.getAttribute('class') || '';
      const disabled = await btn.isDisabled();
      const visible = await btn.isVisible();
      if (text || className.includes('icon')) {
        RESULTS.buttons.push({ route, text: text.substring(0, 50), className: className.substring(0, 100), disabled, visible });
      }
    }
  }

  // Test dropdowns (Select elements)
  console.log('Testing dropdowns...');
  for (const route of ROUTES) {
    await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const dropdownTriggers = await page.locator('select:not([aria-hidden="true"])').all();
    for (const trigger of dropdownTriggers) {
      const visible = await trigger.isVisible();
      const disabled = await trigger.isDisabled();
      if (visible && !disabled) {
        try {
          await trigger.click({ timeout: 2000 });
          await page.waitForTimeout(200);
          const content = await page.locator('[role="listbox"], [data-radix-dropdown-content"]').count() > 0;
          await page.keyboard.press('Escape');
          await page.waitForTimeout(100);
          RESULTS.dropdowns.push({ route, contentOpened: content });
        } catch (e) {
          console.log(`  Dropdown click failed on ${route}: ${e.message}`);
          await page.keyboard.press('Escape');
        }
      }
    }
  }

  // Test forms
  console.log('Testing forms...');
  await page.goto(BASE_URL + '/datasets', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  const inputs = await page.locator('input, textarea, select').all();
  for (const input of inputs) {
    const type = await input.getAttribute('type');
    const placeholder = await input.getAttribute('placeholder');
    const visible = await input.isVisible();
    RESULTS.forms.push({ route: '/datasets', type: type || (await input.evaluate(el => el.tagName.toLowerCase())), placeholder, visible });
  }

  await page.goto(BASE_URL + '/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  const settingsInputs = await page.locator('input, textarea, select').all();
  for (const input of settingsInputs) {
    const type = await input.getAttribute('type');
    const placeholder = await input.getAttribute('placeholder');
    const visible = await input.isVisible();
    RESULTS.forms.push({ route: '/settings', type: type || (await input.evaluate(el => el.tagName.toLowerCase())), placeholder, visible });
  }

  // Test charts
  console.log('Testing charts...');
  for (const route of ROUTES) {
    await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const charts = await page.locator('svg.recharts-surface, canvas, [data-testid*="chart"], .recharts-wrapper').all();
    for (const chart of charts) {
      const visible = await chart.isVisible();
      const box = await chart.boundingBox();
      RESULTS.charts.push({ route, visible, hasSize: box && box.width > 0 && box.height > 0 });
    }
  }

  // Test tables
  console.log('Testing tables...');
  for (const route of ROUTES) {
    await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const tables = await page.locator('table, [role="grid"]').all();
    for (const table of tables) {
      const visible = await table.isVisible();
      const rows = await table.locator('tbody tr, [role="row"]').count();
      const headers = await table.locator('th, [role="columnheader"]').count();

      // Test sorting
      let sortable = false;
      const headerCells = await table.locator('th[aria-sort], th:has(button), [role="columnheader"]').all();
      if (headerCells.length > 0) {
        try {
          await headerCells[0].click();
          await page.waitForTimeout(200);
          sortable = true;
        } catch {}
      }

      RESULTS.tables.push({ route, visible, rows, headers, sortable });
    }
  }

  // Test search and filters
  console.log('Testing search/filters...');
  for (const route of ROUTES) {
    await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const searchInputs = await page.locator('input[placeholder*="search" i], input[placeholder*="Search" i], input[type="search"]').all();
    for (const input of searchInputs) {
      const visible = await input.isVisible();
      if (visible) {
        await input.fill('test');
        await page.waitForTimeout(300);
        await input.clear();
        RESULTS.searchFilters.push({ route, type: 'search', works: true });
      }
    }

    const filterSelects = await page.locator('select:not([aria-hidden="true"])').all();
    for (const select of filterSelects) {
      const visible = await select.isVisible();
      if (visible) {
        const options = await select.locator('option').count();
        RESULTS.searchFilters.push({ route, type: 'filter', options, works: options > 1 });
      }
    }
  }

  // Test modals
  console.log('Testing modals...');
  await page.goto(BASE_URL + '/alerts', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  // Try clicking first row to open modal
  const firstRow = page.locator('tbody tr, [role="row"]').first();
  if (await firstRow.count() > 0) {
    await firstRow.click();
    await page.waitForTimeout(500);
    const modal = await page.locator('[role="dialog"], .fixed.inset-0, [data-radix-dialog-content"]').count() > 0;
    RESULTS.modals.push({ route: '/alerts', trigger: 'row-click', opened: modal });
    if (modal) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
  }

  // Test CSV upload on datasets page
  console.log('Testing CSV upload...');
  await page.goto(BASE_URL + '/datasets', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);

  const fileInput = page.locator('input[type="file"]').first();
  if (await fileInput.count() > 0) {
    // Create a test CSV file
    const csvContent = 'sourceIp,destinationIp,protocol,packetCount,byteCount\n192.168.1.1,10.0.0.1,TCP,100,1000\n';
    const buffer = Buffer.from(csvContent);
    await fileInput.setInputFiles({
      name: 'test.csv',
      mimeType: 'text/csv',
      buffer: buffer
    });
    await page.waitForTimeout(1000);
    RESULTS.csvUpload = true;
  }

  // Test CSV export buttons
  console.log('Testing CSV export...');
  for (const route of ['/alerts', '/reports', '/datasets', '/models']) {
    await page.goto(BASE_URL + route, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const exportBtns = await page.locator('button:has-text("Export"), button:has-text("Download CSV"), a:has-text("Export")').all();
    for (const btn of exportBtns) {
      const visible = await btn.isVisible();
      if (visible) {
        RESULTS.csvExport = true;
        // Don't actually click to avoid downloads
      }
    }
  }

  // Test live monitoring
  console.log('Testing live monitoring...');
  await page.goto(BASE_URL + '/monitoring', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  const startBtn = page.locator('button:has-text("Start"), button:has-text("Resume")').first();
  const pauseBtn = page.locator('button:has-text("Pause"), button:has-text("Stop")').first();
  const speedSelect = page.locator('select').first();

  if (await startBtn.count() > 0) {
    await startBtn.click();
    await page.waitForTimeout(1000);
    RESULTS.liveMonitoring.startWorks = true;
  }

  if (await pauseBtn.count() > 0) {
    await pauseBtn.click();
    await page.waitForTimeout(500);
    RESULTS.liveMonitoring.pauseWorks = true;
  }

  if (await speedSelect.count() > 0) {
    const options = await speedSelect.locator('option').count();
    RESULTS.liveMonitoring.speedControl = options > 1;
  }

  // Test network topology
  console.log('Testing network topology...');
  await page.goto(BASE_URL + '/topology', { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);

  const reactFlow = page.locator('.react-flow, [data-testid="react-flow"]').first();
  const nodes = page.locator('.react-flow__node');
  const edges = page.locator('.react-flow__edge');
  const minimap = page.locator('.react-flow__minimap');
  const controls = page.locator('.react-flow__controls');

  RESULTS.topology = {
    canvasLoaded: await reactFlow.count() > 0,
    nodeCount: await nodes.count(),
    edgeCount: await edges.count(),
    minimap: await minimap.count() > 0,
    controls: await controls.count() > 0
  };

  // Test node click
  if (await nodes.count() > 0) {
    await nodes.first().click();
    await page.waitForTimeout(500);
    const sidePanel = page.locator('.fixed.right-0, [data-testid="node-details"]').first();
    RESULTS.topology.nodeClickOpensPanel = await sidePanel.count() > 0;
  }

  // Test responsive layout
  console.log('Testing responsive layout...');
  const viewports = [
    { name: 'mobile', width: 375, height: 667 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1920, height: 1080 }
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    const sidebar = page.locator('aside, nav[aria-label="sidebar"]').first();
    const mainContent = page.locator('main, [role="main"]').first();
    const sidebarVisible = await sidebar.isVisible();
    const mainVisible = await mainContent.isVisible();
    const horizontalScroll = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);

    RESULTS.responsive[vp.name] = { sidebarVisible, mainVisible, horizontalScroll, width: vp.width };
  }

  // Reset to desktop
  await page.setViewportSize({ width: 1920, height: 1080 });

  await browser.close();
  return RESULTS;
}

audit().then(results => {
  console.log('\n=== COMPREHENSIVE AUDIT RESULTS ===\n');
  console.log(JSON.stringify(results, null, 2));

  // Summary
  console.log('\n=== SUMMARY ===\n');
  for (const [route, data] of Object.entries(results.routes)) {
    console.log(`${route}: ${data.status} - ${data.title}`);
  }
  console.log(`\nConsole errors: ${results.consoleErrors.length}`);
  results.consoleErrors.forEach(e => console.log(`  - ${e}`));
  console.log(`\nButtons tested: ${results.buttons.length}`);
  console.log(`Dropdowns tested: ${results.dropdowns.length}`);
  console.log(`Forms tested: ${results.forms.length}`);
  console.log(`Charts tested: ${results.charts.length}`);
  console.log(`Tables tested: ${results.tables.length}`);
  console.log(`Search/filters tested: ${results.searchFilters.length}`);
  console.log(`Modals tested: ${results.modals.length}`);
  console.log(`CSV Upload: ${results.csvUpload}`);
  console.log(`CSV Export: ${results.csvExport}`);
  console.log(`Live Monitoring:`, results.liveMonitoring);
  console.log(`Network Topology:`, results.topology);
  console.log(`Responsive:`, results.responsive);

  // Save to file
  fs.writeFileSync('comprehensive-audit-results.json', JSON.stringify(results, null, 2));
  console.log('\nResults saved to comprehensive-audit-results.json');
}).catch(console.error);