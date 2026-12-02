import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto('http://localhost:4173/#/quotes', { waitUntil: 'load' })
await page.waitForSelector('table')
await page.locator('table tbody tr a').first().click()
await page.waitForSelector('[data-testid="save-quote"]')
await page.waitForTimeout(1000)
const info = await page.evaluate(() => {
  const w = (el) => (el ? Math.round(el.getBoundingClientRect().width) : null)
  const chain = []
  let el = document.querySelector('main > div > div')
  while (el) {
    const cs = getComputedStyle(el)
    chain.push({
      tag: el.tagName,
      cls: String(el.className || '').slice(0, 80),
      width: w(el),
      minWidth: cs.minWidth,
      display: cs.display,
      flex: cs.flex,
    })
    el = el.parentElement
  }
  const grid = document.querySelector('.space-y-5 > div.grid')
  const gridInfo = grid
    ? {
        width: w(grid),
        columns: getComputedStyle(grid).gridTemplateColumns,
        items: [...grid.children].map((c) => ({
          cls: String(c.className).slice(0, 60),
          width: w(c),
        })),
      }
    : null
  return { innerWidth: window.innerWidth, chain, gridInfo }
})
console.log(JSON.stringify(info, null, 2))
await browser.close()
