import { chromium } from 'playwright-core'

const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const browser = await chromium.launch({ executablePath: edge, headless: true })
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
const page = await context.newPage()
page.on('console', (message) => console.log('CONSOLE', message.type(), message.text()))
page.on('pageerror', (error) => console.log('PAGEERROR', error.message, '\n', error.stack))
page.on('requestfailed', (request) => console.log('REQFAIL', request.url(), request.failure()?.errorText))
await page.goto('http://localhost:4173/', { waitUntil: 'load' })
await page.waitForTimeout(2500)
console.log('URL', page.url())
console.log('ROOT_LEN', await page.evaluate(() => document.getElementById('root').innerHTML.length))
console.log('ROOT', await page.evaluate(() => document.getElementById('root').innerHTML.slice(0, 300)))
await browser.close()
