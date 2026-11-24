const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACTS_DIR = 'C:\\Users\\LLED\\.gemini\\antigravity\\brain\\c8db38de-0831-4aaf-b475-6c174a73b2e8';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function main() {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });

  await page.goto('http://localhost:3000/admin/login', { waitUntil: 'load' });
  await page.type('input[type="text"]', 'admin');
  await page.type('input[type="password"]', 'AdminPass123!');
  
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
    page.click('button[type="submit"]')
  ]);

  // Give Next.js router a moment to redirect to /admin
  await page.waitForFunction(() => window.location.pathname === '/admin', { timeout: 10000 }).catch(() => {});
  await new Promise(r => setTimeout(r, 2000));

  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'v5_admin_dashboard_1440px.png'), fullPage: false });
  console.log('Saved authenticated admin dashboard screenshot!');

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
