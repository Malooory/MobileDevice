const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const URL = process.env.REDFINGER_URL || 'https://www.redfinger.com';
const DATA_DIR = process.env.DATA_DIR || '/data';
fs.mkdirSync(DATA_DIR, { recursive: true });

(async () => {
  const context = await chromium.launchPersistentContext(path.join(DATA_DIR, 'profile'), {
    headless: false,
    viewport: null,
    args: ['--no-sandbox', '--window-position=0,0', '--window-size=1280,800'],
  });
  const page = context.pages()[0] || (await context.newPage());
  await page.goto(URL, { waitUntil: 'domcontentloaded' }).catch(() => {});
  console.log('Browser is up. Open the service URL and log in yourself.');
  context.on('close', () => process.exit(0));
})();
