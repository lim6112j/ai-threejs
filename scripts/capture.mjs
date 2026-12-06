import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (message) => console.log('console:', message.type(), message.text()));
page.on('pageerror', (error) => console.log('pageerror:', error.message));
await page.goto(process.env.SCENE_URL ?? 'http://127.0.0.1:4173', { waitUntil: 'commit', timeout: 15000 });
await page.waitForTimeout(2000);
console.log('error panel:', await page.locator('#error').evaluate((element) => ({ hidden: element.hidden, text: element.textContent })));
console.log('loading:', await page.locator('#loading').getAttribute('class'));
console.log('dom:', await page.evaluate(() => ({ text: document.body.innerText.slice(0, 300), visibility: document.visibilityState, heading: getComputedStyle(document.querySelector('h1')).cssText, headingRect: document.querySelector('h1').getBoundingClientRect().toJSON(), canvasRect: document.querySelector('canvas').getBoundingClientRect().toJSON() })));
await page.screenshot({ path: process.env.SCREENSHOT_PATH ?? '/tmp/space-monster-desktop.png', animations: 'disabled' });
await browser.close();
