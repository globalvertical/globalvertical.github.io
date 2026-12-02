import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
await page.goto('http://localhost:4173/#/quotes/new', { waitUntil: 'load' })
await page.waitForSelector('[data-testid="trade-EXW"]')
await page.waitForTimeout(600)
const info = await page.evaluate(() => {
  const w = (el) => (el ? Math.round(el.getBoundingClientRect().width) : null)
  const chain = []
  let el = document.querySelector('.space-y-5')
  while (el) {
    chain.push({ tag: el.tagName, cls: String(el.className || '').slice(0, 90), width: w(el) })
    el = el.parentElement
  }
  const header = document.querySelector('header')
  const headerKids = header
    ? [...header.querySelectorAll('*')].map((node) => ({
        tag: node.tagName,
        cls: String(node.className || '').slice(0, 70),
        width: w(node),
        text: (node.textContent || '').trim().slice(0, 24),
      })).filter((node) => node.width > 100).slice(0, 12)
    : []
  return {
    innerWidth: window.innerWidth,
    clientWidth: document.documentElement.clientWidth,
    htmlWidth: w(document.documentElement),
    bodyWidth: w(document.body),
    bodyScrollWidth: document.body.scrollWidth,
    headerWidth: w(header),
    headerKids,
    chain,
  }
})
console.log(JSON.stringify(info, null, 2))
await browser.close()
