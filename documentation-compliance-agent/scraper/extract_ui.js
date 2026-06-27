const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const config = require("../config/config.json");

// Ensure required directories exist
function ensureDirectories() {
  const dirs = ["screenshots", "data", "reports"];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`✓ Created directory: ${dir}`);
    }
  });
}

// Retry logic for operations
async function retry(operation, maxRetries = 3, delayMs = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      console.warn(`⚠ Attempt ${i + 1} failed, retrying in ${delayMs}ms...`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}

// Verify login success by checking for dashboard indicators
async function verifyLogin(page) {
  await page.waitForTimeout(2000);
  
  // Check if we're still on login page
  const currentUrl = page.url();
  if (currentUrl.includes("login")) {
    throw new Error("Login verification failed: Still on login page");
  }
  
  console.log(`✓ Login verified - redirected to: ${currentUrl}`);
  return true;
}

async function extractPageData(page, pageUrl) {
  return await page.evaluate((currentPageUrl) => {
    const items = [];

    document.querySelectorAll("h1,h2,h3,p,a,button,input,label,textarea,select").forEach((el, index) => {
      items.push({
        page_url: currentPageUrl,
        component_type: el.tagName.toLowerCase(),
        component_selector: el.id
          ? `#${el.id}`
          : `${el.tagName.toLowerCase()}:nth-of-type(${index + 1})`,
        actual_text_content: el.innerText || el.value || el.placeholder || "",
        retrieved_at: new Date().toISOString()
      });
    });

    return items;
  }, pageUrl);
}

async function main() {
  console.log("🚀 Starting documentation compliance agent...\n");
  
  // Check and create required directories
  ensureDirectories();
  
  // Validate config
  if (!config.target_url || !config.login_email || !config.login_password) {
    throw new Error("Missing required config: target_url, login_email, or login_password");
  }

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  let allData = [];
  let loginSuccessful = false;

  try {
    // Step 1: Navigate to landing page
    console.log("📍 Step 1: Navigating to login page...");
    await retry(() => page.goto(config.target_url, { waitUntil: "networkidle" }));
    console.log("✓ Page loaded successfully\n");

    // Capture landing page
    const landingScreenshot = path.join("screenshots", "landing.png");
    await page.screenshot({ path: landingScreenshot, fullPage: true });
    console.log(`✓ Landing screenshot saved: ${landingScreenshot}`);

    const landingData = await extractPageData(page, "/landing");
    allData.push(...landingData);
    console.log(`✓ Extracted ${landingData.length} UI components from landing page\n`);

    // Step 2: Login
    console.log("📍 Step 2: Performing login...");
    const inputs = await page.locator("input").count();
    
    if (inputs < 2) {
      throw new Error(`Expected at least 2 input fields, found ${inputs}`);
    }

    // Fill email
    console.log("  → Filling email field...");
    await page.locator("input").first().fill(config.login_email);
    console.log("  ✓ Email filled");

    // Fill password
    console.log("  → Filling password field...");
    await page.locator("input").nth(1).fill(config.login_password);
    console.log("  ✓ Password filled");

    // Click login button
    console.log("  → Clicking login button...");
    const buttons = await page.locator("button").count();
    if (buttons === 0) {
      throw new Error("No login button found on the page");
    }
    
    await page.locator("button").first().click();
    console.log("  ✓ Button clicked");

    // Step 3: Verify login
    console.log("\n📍 Step 3: Verifying login...");
    await retry(() => verifyLogin(page), 5, 1000);
    loginSuccessful = true;
    console.log("");

    // Step 4: Capture dashboard
    console.log("📍 Step 4: Capturing dashboard...");
    await page.waitForLoadState("networkidle").catch(() => null);
    await page.waitForTimeout(2000);

    const dashboardScreenshot = path.join("screenshots", "dashboard.png");
    await page.screenshot({ path: dashboardScreenshot, fullPage: true });
    console.log(`✓ Dashboard screenshot saved: ${dashboardScreenshot}`);

    const dashboardData = await extractPageData(page, page.url());
    allData.push(...dashboardData);
    console.log(`✓ Extracted ${dashboardData.length} UI components from dashboard\n`);

    // Step 5: Save data
    console.log("📍 Step 5: Saving extracted data...");
    const outputFile = path.join("data", "extracted_ui.json");
    fs.writeFileSync(outputFile, JSON.stringify(allData, null, 2));
    console.log(`✓ Data saved: ${outputFile}`);
    console.log(`✓ Total components extracted: ${allData.length}\n`);

    console.log("✅ All tasks completed successfully!");

  } catch (error) {
    console.error("\n❌ Error occurred:", error.message);
    if (!loginSuccessful) {
      console.error("🔴 Login failed - check your credentials and ensure the website is accessible");
    }
    process.exit(1);
  } finally {
    await browser.close();
  }
}

main().catch(console.error);