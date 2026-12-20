const { chromium } = require('playwright');
(async () => {
  const ext = '/app/ext';
  const ctx = await chromium.launchPersistentContext('/data/profile', {
    headless: false,
    args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`, '--no-sandbox'],
  });
  const page = await ctx.newPage();
  await page.goto(process.env.START_URL || 'https://example.com');
  console.log('running');
  setInterval(() => {}, 1 << 30);
})();
