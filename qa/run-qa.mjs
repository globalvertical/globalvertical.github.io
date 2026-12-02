import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const BASE = 'http://localhost:4173/'
const OUT = path.resolve('.tmp/qa')
const DL = path.resolve('.tmp/downloads')
fs.rmSync(OUT, { recursive: true, force: true })
fs.rmSync(DL, { recursive: true, force: true })
fs.mkdirSync(OUT, { recursive: true })
fs.mkdirSync(DL, { recursive: true })

const results = []
const check = (name, ok, detail = '') => {
  results.push({ name, ok: Boolean(ok), detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  - ' + detail : ''}`)
}
const moneyOf = (text) => Number(String(text).replace(/[^0-9.]/g, '')) || 0

const browser = await chromium.launch({ executablePath: EDGE, headless: true })
const context = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  acceptDownloads: true,
})
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(`PAGEERROR ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`CONSOLE ${message.text()}`)
})

const shot = async (name) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true })
}
const langButton = (code) => page.locator('aside').getByTestId(`lang-${code}`)
const bodyText = () => page.locator('body').innerText()
const serviceTermIds = ['port_to_port', 'door_to_port', 'port_to_door', 'door_to_door', 'dap', 'ddp']
const allServiceTermsEnabled = async () => {
  for (const id of serviceTermIds) {
    if (!(await page.getByTestId(`service-${id}`).isEnabled())) return false
  }
  return true
}

try {
  await page.goto(BASE, { waitUntil: 'load' })
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.waitForSelector('h1')

  /* 1. default language */
  const h1Zh = (await page.locator('h1').first().innerText()).trim()
  const asideZh = await page.locator('aside').innerText()
  check('default UI is Chinese', h1Zh.includes('\u7f8e\u56fd\u6574\u67dc\u62a5\u4ef7\u5de5\u4f5c\u53f0') && asideZh.includes('\u6982\u89c8'), h1Zh)
  await shot('01-dashboard-zh')

  /* 2. switch to English */
  await langButton('en').click()
  await page.waitForTimeout(250)
  const asideEn = await page.locator('aside').innerText()
  const h1En = (await page.locator('h1').first().innerText()).trim()
  const cjkInEn = /[\u4e00-\u9fa5]/.test(asideEn.replace('\u4e2d\u6587', ''))
  check('switch to EN changes nav/heading', asideEn.includes('Overview') && h1En.includes('US FCL'), h1En)
  check('EN UI has no residual Chinese', !cjkInEn, cjkInEn ? 'found CJK' : 'clean')
  await shot('02-dashboard-en')
  await langButton('zh').click()
  await page.waitForTimeout(200)

  /* 3. new quote + trade-term visibility */
  await page.goto(`${BASE}#/quotes/new`)
  await page.waitForSelector('[data-testid="trade-EXW"]')

  await page.getByTestId('trade-EXW').click()
  check('EXW: all six service terms selectable', await allServiceTermsEnabled())
  check('EXW: origin stage visible (full chain)', (await page.getByTestId('stage-origin').count()) === 1)
  check('EXW: ocean + destination stages visible', (await page.getByTestId('stage-ocean').count()) === 1 && (await page.getByTestId('stage-destination').count()) === 1)
  await shot('03-matrix-exw')

  await page.getByTestId('trade-FOB').click()
  check('FOB: all six service terms selectable', await allServiceTermsEnabled())
  check('FOB: origin stage hidden', (await page.getByTestId('stage-origin').count()) === 0)
  check('FOB: ocean stage visible', (await page.getByTestId('stage-ocean').count()) === 1)
  check('FOB: customer note mentions shipper', (await bodyText()).includes('\u56fd\u5185\u6bb5\u7531\u53d1\u8d27\u4eba\u627f\u62c5'))
  await shot('04-matrix-fob')

  await page.getByTestId('trade-CIF').click()
  check('CIF: all six service terms selectable', await allServiceTermsEnabled())
  check('CIF: origin hidden', (await page.getByTestId('stage-origin').count()) === 0)
  check('CIF: ocean hidden', (await page.getByTestId('stage-ocean').count()) === 0)
  check('CIF: destination visible', (await page.getByTestId('stage-destination').count()) === 1)
  check(
    'CIF: note says supplier bears origin + ocean freight',
    (await bodyText()).includes('\u56fd\u5185\u6bb5\u4e0e\u6d77\u8fd0\u8d39\uff08\u542b\u4fdd\u9669\uff09\u7531\u4f9b\u8d27\u5546'),
  )

  /* 4. fill quote */
  await page.getByLabel('\u5ba2\u6237\u516c\u53f8\u540d').fill('Atlas Home Goods LLC')
  await page.getByLabel('\u8054\u7cfb\u4eba').fill('Sophia Lin')
  await page.getByLabel('\u7535\u8bdd').fill('+1 213 555 0101')
  await page.getByLabel('\u90ae\u7bb1').fill('sophia@atlashome.com')
  await page.getByLabel('\u8857\u9053 / Street').fill('1200 S Santa Fe Ave')
  await page.getByLabel('\u57ce\u5e02 / City').fill('Los Angeles')
  await page.getByLabel('\u5dde / State').fill('CA')
  await page.getByLabel('\u90ae\u7f16 / ZIP').fill('90021')
  await page.getByLabel('\u54c1\u540d\uff08\u4e2d\u6587\uff09').fill('Kitchen storage goods CN')
  await page.getByLabel('\u54c1\u540d\uff08\u82f1\u6587\uff09').fill('Kitchen storage goods')
  await page.getByLabel('HS Code').fill('7323.99')
  await page.getByLabel('\u4ef6\u6570').fill('640')
  await page.getByLabel('\u6bdb\u91cd (KGS)').fill('15200')
  await page.getByLabel('\u4f53\u79ef (CBM)').fill('76.5')
  await page.getByLabel('\u8d27\u503c (USD)').fill('86000')
  await page.getByLabel('\u72b6\u6001').selectOption('quoted')
  await page.waitForTimeout(300)

  /* 5. DDP coverage + totals */
  await page.getByTestId('service-ddp').click()
  await page.waitForTimeout(300)
  const ddpTotalText = await page.getByTestId('grand-total').innerText()
  const ddpTotal = moneyOf(ddpTotalText)
  const customsDdp = await page.getByTestId('stage-customs').innerText()
  const taxDdp = await page.getByTestId('stage-tax').innerText()
  check('CIF+DDP: customs stage included', customsDdp.includes('\u2705'), customsDdp.replace(/\n/g, ' '))
  check('CIF+DDP: tax stage included with value', taxDdp.includes('\u2705') && moneyOf(taxDdp) > 0, taxDdp.replace(/\n/g, ' '))
  check('CIF+DDP: total > 0', ddpTotal > 0, ddpTotalText)
  check('CIF+DDP: supplier panel shown', (await bodyText()).includes('\u4f9b\u5e94\u5546\u627f\u62c5\uff08\u4e0d\u5411\u5ba2\u6237\u6536\u8d39\uff09'))
  await shot('05-editor-ddp')

  /* 6. DAP comparison */
  await page.getByTestId('service-dap').click()
  await page.waitForTimeout(300)
  const dapTotalText = await page.getByTestId('grand-total').innerText()
  const dapTotal = moneyOf(dapTotalText)
  const customsDap = await page.getByTestId('stage-customs').innerText()
  const taxDap = await page.getByTestId('stage-tax').innerText()
  check('CIF+DAP: total decreases', dapTotal < ddpTotal, `${dapTotal} < ${ddpTotal}`)
  check('CIF+DAP: customs stage excluded', customsDap.includes('\u274c'), customsDap.replace(/\n/g, ' '))
  check('CIF+DAP: tax stage excluded', taxDap.includes('\u274c'), taxDap.replace(/\n/g, ' '))
  check(
    'CIF+DAP: duty notice in not-covered block',
    (await bodyText()).includes('DAP\uff1a\u7f8e\u56fd\u8fdb\u53e3\u5173\u7a0e\u53ca\u8fdb\u53e3\u7a0e\u8d39\u7531\u4e70\u65b9\u627f\u62c5\uff0c\u672a\u8ba1\u5165\u672c\u62a5\u4ef7\u3002'),
  )
  await shot('06-editor-dap')

  /* 7. save v1 with DDP */
  await page.getByTestId('service-ddp').click()
  await page.waitForTimeout(200)
  await page.getByTestId('save-quote').click()
  await page.waitForFunction(() => /#\/quotes\/[0-9a-f-]{36}/.test(location.hash), null, { timeout: 20000 })
  await page.waitForSelector('[data-testid="save-quote"]')
  await page.waitForTimeout(900)
  const quoteId = (await page.evaluate(() => location.hash)).split('/')[2]
  check('save navigates to quote detail and creates version', /[0-9a-f-]{36}/.test(quoteId), quoteId)

  /* 8. edit -> save v2 as DAP */
  await page.getByTestId('service-dap').click()
  await page.waitForTimeout(300)
  await page.getByTestId('save-quote').click()
  await page.waitForTimeout(2000)
  const timeline = await bodyText()
  check('version history contains v1 and v2', timeline.includes('v1') && timeline.includes('v2'))
  check('v2 total equals DAP total', moneyOf(await page.getByTestId('grand-total').innerText()) === dapTotal)

  /* 9. list shows quote */
  await page.goto(`${BASE}#/quotes`)
  await page.waitForSelector('table')
  const listText = await bodyText()
  check('quote list shows new quote', listText.includes('Atlas Home Goods LLC') && listText.includes('USFCL-'))
  await shot('07-list')

  /* 10. open editor + exports */
  await page.goto(`${BASE}#/quotes/${quoteId}`)
  await page.waitForSelector('[data-testid="export-excel"]')
  await page.waitForTimeout(600)

  const themeCount = await page.locator('[data-testid^="theme-"]').count()
  check('theme picker offers at least five styles', themeCount >= 5, String(themeCount))
  await page.getByTestId('theme-ivory-gold').click()
  await page.waitForTimeout(400)
  check('theme selection applies (dirty state)', (await bodyText()).includes('\u672a\u4fdd\u5b58\u7684\u4fee\u6539'))

  const downloadTo = async (testId, filename, timeout = 180000) => {
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout }),
      page.getByTestId(testId).click(),
    ])
    const target = path.join(DL, filename)
    await download.saveAs(target)
    const size = fs.statSync(target).size
    check(`${testId} download`, size > 5000, `${filename} ${size} bytes`)
    return target
  }

  await downloadTo('export-excel', 'quote-zh.xlsx')
  await downloadTo('export-pdf-desktop', 'quote-desktop.pdf')
  await downloadTo('export-pdf-mobile', 'quote-mobile.pdf')
  await downloadTo('export-archive', 'quote-archive.json')

  /* 11. English export */
  await langButton('en').click()
  await page.waitForTimeout(300)
  await downloadTo('export-excel', 'quote-en.xlsx')
  const enEditor = await bodyText()
  const zhLabels = ['\u5ba2\u6237\u4fe1\u606f', '\u8d27\u7269\u4fe1\u606f', '\u8d39\u7528\u660e\u7ec6', '\u5df2\u6db5\u76d6', '\u672a\u6db5\u76d6', '\u62a5\u4ef7\u6c47\u603b', '\u5bfc\u51fa\u6837\u5f0f']
  check('EN editor has no Chinese UI labels', zhLabels.every((label) => !enEditor.includes(label)), 'checked')
  await shot('08-editor-en')
  await langButton('zh').click()

  /* 12. version snapshot page */
  await page.goto(`${BASE}#/quotes/${quoteId}/versions/1`)
  await page.waitForTimeout(2500)
  const versionText = await bodyText()
  check('version snapshot page shows locked state', versionText.includes('\u5df2\u9501\u5b9a') && versionText.includes('v1'))
  await shot('09-version')

  /* 13. mobile responsiveness */
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${BASE}#/`)
  await page.waitForSelector('h1')
  await page.waitForTimeout(800)
  const dashOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check('mobile dashboard: no horizontal overflow', dashOverflow <= 2, String(dashOverflow))
  check('mobile: top nav visible', await page.locator('header').isVisible())
  await shot('10-mobile-dashboard')

  await page.goto(`${BASE}#/quotes/${quoteId}`)
  await page.waitForSelector('[data-testid="save-quote"]')
  await page.waitForTimeout(800)
  const editorOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check('mobile editor: no horizontal overflow', editorOverflow <= 2, String(editorOverflow))
  await shot('11-mobile-editor')
} catch (error) {
  console.log('QA SCRIPT ERROR', error)
  errors.push(`SCRIPT ${error.message}`)
  try {
    await shot('99-error')
  } catch {
    /* ignore */
  }
} finally {
  console.log('\nERRORS:', errors.length ? errors : 'none')
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ results, errors }, null, 2))
  await browser.close()
  const failed = results.filter((item) => !item.ok)
  console.log(`\nRESULT: ${results.length - failed.length}/${results.length} passed`)
  if (failed.length) {
    console.log('FAILED:', failed.map((item) => item.name).join(' | '))
    process.exitCode = 1
  }
}
