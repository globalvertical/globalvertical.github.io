import { chromium } from 'playwright-core'

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
})
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })
await page.goto('http://localhost:4173/#/quotes', { waitUntil: 'load' })
await page.waitForSelector('table')
await page.locator('table tbody tr a').first().click()
await page.waitForSelector('[data-testid="save-quote"]')
await page.waitForTimeout(800)

const inspect = async (layoutName) => {
  await page.getByRole('button', { name: '预览文档' }).click()
  const frame = page.frameLocator('iframe[title="quotation-preview"]')
  await frame.locator('body').waitFor()
  await page.waitForTimeout(800)
  const problems = await frame.locator('body').evaluate(() => {
    const issues = []
    document.querySelectorAll('.pd-root *').forEach((el) => {
      const style = getComputedStyle(el)
      if (style.display === 'none' || style.visibility === 'hidden') return
      const text = (el.textContent || '').trim()
      if (!text || el.children.length > 0) return
      if (el.scrollWidth > el.clientWidth + 2 && style.overflow !== 'visible') {
        issues.push({ type: 'clip-x', cls: el.className, text: text.slice(0, 40) })
      }
      const rect = el.getBoundingClientRect()
      const root = document.querySelector('.pd-root').getBoundingClientRect()
      if (rect.right > root.right + 1 || rect.left < root.left - 1) {
        issues.push({ type: 'overflow', cls: el.className, text: text.slice(0, 40), right: Math.round(rect.right) })
      }
    })
    return issues.slice(0, 15)
  })
  console.log(layoutName, 'problems:', problems.length ? JSON.stringify(problems, null, 1) : 'none')
  await page.getByRole('button', { name: '关闭' }).last().click()
  await page.waitForTimeout(300)
}

await inspect('desktop')
await page.getByRole('button', { name: '预览文档' }).click()
await page.locator('[role="dialog"]').getByRole('button', { name: 'Mobile PDF', exact: true }).click()
await page.waitForTimeout(800)
const frame = page.frameLocator('iframe[title="quotation-preview"]')
const problems = await frame.locator('body').evaluate(() => {
  const issues = []
  const root = document.querySelector('.pd-root').getBoundingClientRect()
  document.querySelectorAll('.pd-root *').forEach((el) => {
    const style = getComputedStyle(el)
    if (style.display === 'none' || style.visibility === 'hidden') return
    const rect = el.getBoundingClientRect()
    if (rect.width > 0 && (rect.right > root.right + 1 || rect.left < root.left - 1)) {
      issues.push({ type: 'overflow', cls: el.className, text: (el.textContent || '').trim().slice(0, 40) })
    }
  })
  return issues.slice(0, 15)
})
console.log('mobile problems:', problems.length ? JSON.stringify(problems, null, 1) : 'none')
await browser.close()
