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
  await page.setViewport({ width: 1280, height: 1200, deviceScaleFactor: 2 });

  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('savereel_cookie_consent', 'accepted');
    localStorage.setItem('mediasaver_cookie_consent', 'accepted');
  });

  console.log('Navigating to brand-preview to capture Result Card...');
  await page.goto('http://localhost:3000/brand-preview', { waitUntil: 'load', timeout: 60000 });
  await new Promise(r => setTimeout(r, 1000));

  const sections = await page.$$('section');
  if (sections.length >= 5) {
    const s5 = sections[4];
    await s5.screenshot({ path: path.join(ARTIFACTS_DIR, 'v5_result_card.png') });
    console.log('Saved v5_result_card.png successfully!');
  } else {
    console.log('Sections length was:', sections.length);
  }

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
