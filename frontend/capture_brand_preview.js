const puppeteer = require('puppeteer-core');
const path = require('path');

const ARTIFACTS_DIR = 'C:\\Users\\LLED\\.gemini\\antigravity\\brain\\c8db38de-0831-4aaf-b475-6c174a73b2e8';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function main() {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 1600, deviceScaleFactor: 2 });

  // Dismiss cookie banner via localStorage before loading
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('savereel_cookie_consent', 'accepted');
    localStorage.setItem('mediasaver_cookie_consent', 'accepted');
  });

  console.log('Navigating to http://localhost:3000/brand-preview...');
  await page.goto('http://localhost:3000/brand-preview', { waitUntil: 'networkidle0' });

  // 1. Full page overview
  const fullPagePath = path.join(ARTIFACTS_DIR, 'brand_preview_full.png');
  await page.screenshot({ path: fullPagePath, fullPage: true });
  console.log('Saved:', fullPagePath);

  // 2. Focused Section 1: 16, 32, 64px on Light & Dark
  const sections = await page.$$('section');
  if (sections.length > 0) {
    const s1Path = path.join(ARTIFACTS_DIR, 'brand_logo_sizes_light_dark.png');
    await sections[0].screenshot({ path: s1Path });
    console.log('Saved:', s1Path);
  }

  // 3. Section 2: Full logo variants
  if (sections.length > 1) {
    const s2Path = path.join(ARTIFACTS_DIR, 'brand_full_wordmark_variants.png');
    await sections[1].screenshot({ path: s2Path });
    console.log('Saved:', s2Path);
  }

  // 4. Section 3: Design alternatives
  if (sections.length > 2) {
    const s3Path = path.join(ARTIFACTS_DIR, 'brand_design_alternatives.png');
    await sections[2].screenshot({ path: s3Path });
    console.log('Saved:', s3Path);
  }

  await browser.close();
  console.log('All screenshots captured successfully.');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
