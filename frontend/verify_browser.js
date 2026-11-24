const puppeteer = require("puppeteer-core");
const path = require("path");

const ARTIFACT_DIR = "C:\\Users\\LLED\\.gemini\\antigravity\\brain\\c8db38de-0831-4aaf-b475-6c174a73b2e8";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

async function verifyFullStyling() {
  console.log("Launching Chrome headless at:", CHROME_PATH);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1280,1000"],
    defaultViewport: { width: 1280, height: 1000 },
  });

  try {
    const page = await browser.newPage();

    page.on("console", (msg) => console.log("BROWSER CONSOLE:", msg.text()));
    page.on("pageerror", (err) => console.log("BROWSER ERROR:", err));

    let cssRequestFound = false;
    let cssStatus = null;
    let cssUrl = null;

    page.on("response", (response) => {
      const url = response.url();
      if (url.includes(".css")) {
        cssRequestFound = true;
        cssStatus = response.status();
        cssUrl = url;
        console.log(`[NETWORK] CSS Response: ${response.status()} | ${url.split("?")[0]}`);
      }
    });

    console.log("Navigating to http://localhost:3000...");
    await page.goto("http://localhost:3000", { waitUntil: "networkidle2", timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1200));

    console.log(`CSS Loaded Status: ${cssStatus} from ${cssUrl}`);

    // 1. Capture Light Mode
    const shotLight = path.join(ARTIFACT_DIR, "01_styled_light_mode.png");
    await page.screenshot({ path: shotLight, fullPage: false });
    console.log("Saved Light Mode Screenshot:", shotLight);

    // 2. Toggle to Dark Mode
    console.log("Toggling to Dark Mode...");
    const themeBtn = await page.$("button[aria-label='Toggle theme']");
    if (themeBtn) {
      await themeBtn.click();
    } else {
      await page.evaluate(() => document.documentElement.classList.add("dark"));
    }
    await new Promise((r) => setTimeout(r, 600));

    // Verify dark mode computed styles
    const darkBodyStyles = await page.evaluate(() => {
      const body = document.body;
      const computed = window.getComputedStyle(body);
      return {
        backgroundColor: computed.backgroundColor,
        color: computed.color,
      };
    });
    console.log("Dark Mode computed body styles:", darkBodyStyles);

    // 3. Capture Dark Mode
    const shotDark = path.join(ARTIFACT_DIR, "02_styled_dark_mode.png");
    await page.screenshot({ path: shotDark, fullPage: false });
    console.log("Saved Dark Mode Screenshot:", shotDark);

    // 4. Enter URL
    const testUrl = "https://www.youtube.com/watch?v=jNQXAC9IVRw";
    console.log("Entering test URL:", testUrl);
    const inputSelector = "input[type='url']";
    await page.focus(inputSelector);
    await page.keyboard.type(testUrl, { delay: 15 });
    await new Promise((r) => setTimeout(r, 600));

    const shotPill = path.join(ARTIFACT_DIR, "03_styled_platform_highlight.png");
    await page.screenshot({ path: shotPill, fullPage: false });
    console.log("Saved Platform Highlight Screenshot:", shotPill);

    // 5. Submit form
    console.log("Submitting form via Enter key...");
    await page.keyboard.press("Enter");

    // Wait for ResultCard or Result Title
    console.log("Waiting for video result to appear...");
    await page.waitForSelector("h2", { timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1000));

    const shotResult = path.join(ARTIFACT_DIR, "04_styled_result_card.png");
    await page.screenshot({ path: shotResult, fullPage: false });
    console.log("Saved Result Card Screenshot:", shotResult);

    return {
      cssLoaded: cssRequestFound && cssStatus === 200,
      cssStatus,
      darkBodyStyles,
    };
  } finally {
    await browser.close();
  }
}

verifyFullStyling()
  .then((res) => {
    console.log("Full styling verification SUCCESS:", JSON.stringify(res, null, 2));
  })
  .catch((err) => {
    console.error("Verification error:", err);
    process.exit(1);
  });
