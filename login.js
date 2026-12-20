const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const URL = process.env.REDFINGER_URL || 'https://www.redfinger.com';
const DATA_DIR = process.env.DATA_DIR || '/data';
const EMAIL = process.env.FB_EMAIL;
const PASSWORD = process.env.FB_PASSWORD;
const KEEPALIVE_MS = (parseInt(process.env.KEEPALIVE_MINUTES, 10) || 30) * 60 * 1000;

fs.mkdirSync(DATA_DIR, { recursive: true });
const shot = (page, name) =>
  page.screenshot({ path: path.join(DATA_DIR, `${name}.png`), fullPage: true }).catch(() => {});

async function clickFirst(page, selectors, timeout = 8000) {
  for (const sel of selectors) {
    const loc = page.locator(sel).first();
    try {
      await loc.waitFor({ state: 'visible', timeout });
      await loc.click();
      return true;
    } catch {}
  }
  return false;
}

async function facebookLogin(fb) {
  await fb.waitForLoadState('domcontentloaded');
  // Cookie banner, if any
  await clickFirst(fb, [
    'button:has-text("Allow all cookies")',
    'button:has-text("Accept all")',
  ], 3000);
  await fb.fill('input[name="email"]', EMAIL);
  await fb.fill('input[name="pass"]', PASSWORD);
  await fb.click('button[name="login"], #loginbutton');
  await fb.waitForTimeout(4000);
  // "Continue as ..." consent screen
  await clickFirst(fb, [
    'div[role="button"]:has-text("Continue as")',
    'button:has-text("Continue")',
  ], 5000);
}

async function isLoggedIn(page) {
  const text = (await page.content()).toLowerCase();
  return !/log\s?in|sign\s?in/.test(await page.locator('header, nav').first().innerText().catch(() => '')) ||
         text.includes('my cloud phone') || text.includes('log out') || text.includes('logout');
}

(async () => {
  const context = await chromium.launchPersistentContext(path.join(DATA_DIR, 'profile'), {
    headless: true,
    viewport: { width: 1366, height: 800 },
    args: ['--no-sandbox'],
  });
  const page = context.pages()[0] || (await context.newPage());

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  await shot(page, '1-home');

  if (await isLoggedIn(page)) {
    console.log('Already logged in from saved session.');
  } else {
    if (!EMAIL || !PASSWORD) {
      console.error('Not logged in and FB_EMAIL / FB_PASSWORD are not set.');
      process.exit(1);
    }
    await clickFirst(page, [
      'a:has-text("Log in")', 'button:has-text("Log in")',
      'a:has-text("Sign in")', 'button:has-text("Sign in")',
    ]);
    await page.waitForTimeout(2000);
    await shot(page, '2-login-dialog');

    // Facebook usually opens in a popup; fall back to same-tab redirect
    const popupPromise = context.waitForEvent('page', { timeout: 15000 }).catch(() => null);
    const clicked = await clickFirst(page, [
      '[class*="facebook" i]', '[alt*="facebook" i]', 'img[src*="facebook" i]',
      'text=Facebook', 'a:has-text("Facebook")',
    ]);
    if (!clicked) {
      console.error('Could not find the Facebook button. Check 2-login-dialog.png in DATA_DIR.');
      process.exit(1);
    }

    const popup = await popupPromise;
    const fb = popup || page;
    await facebookLogin(fb);
    await page.waitForTimeout(6000);
    await shot(page, '3-after-login');

    const url = fb.url().toLowerCase();
    if (url.includes('checkpoint') || url.includes('two_step') || url.includes('login/identify')) {
      console.error('Facebook is asking for a security check or 2FA. See 3-after-login.png.');
      process.exit(2);
    }
    console.log('Login flow finished. Session saved to', DATA_DIR);
  }

  // Keep the container alive and the session fresh
  setInterval(async () => {
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await shot(page, 'latest');
      console.log(new Date().toISOString(), 'refreshed');
    } catch (e) { console.error('refresh failed', e.message); }
  }, KEEPALIVE_MS);
})();
