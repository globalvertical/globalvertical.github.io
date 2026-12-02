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
const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, acceptDownloads: true })
const page = await context.newPage()
const errors = []
page.on('pageerror', (error) => errors.push(`PAGEERROR ${error.message}`))
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`CONSOLE ${message.text()}`)
})

const shot = async (name) => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true })
const langButton = (code) => page.locator('aside').getByTestId(`lang-${code}`)
const bodyText = () => page.locator('body').innerText()
const serviceTermIds = ['port_to_port', 'door_to_port', 'port_to_door', 'door_to_door', 'dap', 'ddp']
const allServiceTermsEnabled = async () => {
  for (const id of serviceTermIds) {
    if (!(await page.getByTestId(`service-${id}`).isEnabled())) return false
  }
  return true
}

const previewText = async () => {
  const frame = page.frameLocator('iframe[title="quotation-preview"]')
  await frame.locator('body').waitFor({ timeout: 15000 })
  await page.waitForTimeout(600)
  return frame.locator('body').innerText()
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

  /* 2. company profile names */
  await page.goto(`${BASE}#/company`)
  await page.waitForSelector('input')
  await page.waitForTimeout(900)
  const companyEn = await page.getByLabel('\u516c\u53f8\u82f1\u6587\u540d').inputValue()
  const companyZh = await page.getByLabel('\u516c\u53f8\u4e2d\u6587\u540d').inputValue()
  check('seeded company EN name is GlobalVertical', companyEn === 'GlobalVertical', companyEn)
  check('seeded company CN name is 环球沃客', companyZh === '\u73af\u7403\u6c83\u5ba2', companyZh)

  /* 3. admin login + monthly FX */
  await page.locator('aside a').first().click()
  await page.waitForSelector('form')
  await page.getByLabel('\u8d26\u53f7').fill('RAYMOND')
  await page.getByLabel('\u5bc6\u7801').fill('wrong')
  await page.getByRole('button', { name: '\u767b\u5f55' }).click()
  check('admin rejects wrong password', (await bodyText()).includes('\u8d26\u53f7\u6216\u5bc6\u7801\u9519\u8bef'))
  await page.getByLabel('\u5bc6\u7801').fill('RAYMOND')
  await page.getByRole('button', { name: '\u767b\u5f55' }).click()
  await page.waitForTimeout(500)
  const adminText = await bodyText()
  check('admin login shows 1 USD = 6.50 CNY', adminText.includes('1 USD = 6.50 CNY'), adminText.slice(0, 80))
  const rateInput = page.locator('input[type="number"]').first()
  await rateInput.fill('7')
  await page.getByRole('button', { name: '\u4fdd\u5b58', exact: true }).click()
  await page.waitForTimeout(600)
  check('admin rate updates to 7.00', (await bodyText()).includes('1 USD = 7.00 CNY'))
  await rateInput.fill('6.5')
  await page.getByRole('button', { name: '\u4fdd\u5b58', exact: true }).click()
  await page.waitForTimeout(600)
  check('admin rate restored to 6.50', (await bodyText()).includes('1 USD = 6.50 CNY'))
  await shot('02-admin')

  /* 4. dashboard EN switch */
  await page.goto(BASE)
  await page.waitForSelector('h1')
  await langButton('en').click()
  await page.waitForTimeout(250)
  const asideEn = await page.locator('aside').innerText()
  const h1En = (await page.locator('h1').first().innerText()).trim()
  check('switch to EN changes nav/heading', asideEn.includes('Overview') && h1En.includes('US FCL'), h1En)
  check('EN UI has no residual Chinese', !/[\u4e00-\u9fa5]/.test(asideEn.replace('\u4e2d\u6587', '')), 'checked')
  await langButton('zh').click()
  await page.waitForTimeout(200)

  /* 5. new quote + matrix + customer visibility */
  await page.goto(`${BASE}#/quotes/new`)
  await page.waitForSelector('[data-testid="trade-EXW"]')

  await page.getByTestId('trade-EXW').click()
  check('EXW: all six service terms selectable', await allServiceTermsEnabled())
  check('EXW: origin stage visible (full chain)', (await page.getByTestId('stage-origin').count()) === 1)
  await shot('03-matrix-exw')

  await page.getByTestId('trade-FOB').click()
  check('FOB: all six service terms selectable', await allServiceTermsEnabled())
  check('FOB: origin stage hidden', (await page.getByTestId('stage-origin').count()) === 0)
  check('FOB: ocean stage visible', (await page.getByTestId('stage-ocean').count()) === 1)
  check('FOB: customer note mentions shipper', (await bodyText()).includes('\u56fd\u5185\u6bb5\u7531\u53d1\u8d27\u4eba\u627f\u62c5'))

  await page.getByTestId('trade-CIF').click()
  check('CIF: all six service terms selectable', await allServiceTermsEnabled())
  check('CIF: origin hidden', (await page.getByTestId('stage-origin').count()) === 0)
  check('CIF: ocean hidden', (await page.getByTestId('stage-ocean').count()) === 0)
  check('CIF: destination visible', (await page.getByTestId('stage-destination').count()) === 1)
  check(
    'CIF: note says supplier bears origin + ocean freight',
    (await bodyText()).includes('\u56fd\u5185\u6bb5\u4e0e\u6d77\u8fd0\u8d39\uff08\u542b\u4fdd\u9669\uff09\u7531\u4f9b\u8d27\u5546'),
  )
  check('all amounts presented in USD', (await bodyText()).includes('USD') && !(await bodyText()).includes('\u00a5'))

  /* 6. fill quote */
  await page.getByLabel('\u5ba2\u6237\u516c\u53f8\u540d').fill('Atlas Home Goods LLC')
  await page.getByLabel('\u8054\u7cfb\u4eba').fill('Sophia Lin')
  await page.getByLabel('\u7535\u8bdd').fill('+1 213 555 0101')
  await page.getByLabel('\u90ae\u7bb1').fill('sophia@atlashome.com')
  await page.getByLabel('\u8857\u9053 / Street').fill('1200 S Santa Fe Ave')
  await page.getByLabel('\u57ce\u5e02 / City').fill('Los Angeles')
  await page.getByLabel('\u5dde / State').fill('CA')
  await page.getByLabel('\u90ae\u7f16 / ZIP').fill('90021')
  await page.getByLabel('\u54c1\u540d\uff08\u4e2d\u6587\uff09').fill('\u53a8\u623f\u6536\u7eb3\u7528\u54c1')
  await page.getByLabel('\u54c1\u540d\uff08\u82f1\u6587\uff09').fill('Kitchen storage goods')
  await page.getByLabel('HS Code').fill('7323.99')
  await page.getByLabel('\u4ef6\u6570').fill('640')
  await page.getByLabel('\u6bdb\u91cd (KGS)').fill('15200')
  await page.getByLabel('\u4f53\u79ef (CBM)').fill('76.5')
  await page.getByLabel('\u8d27\u503c (USD)').fill('86000')
  await page.getByLabel('\u72b6\u6001').selectOption('quoted')
  await page.waitForTimeout(400)

  /* 7. DDP vs DAP */
  await page.getByTestId('service-ddp').click()
  await page.waitForTimeout(300)
  const ddpTotal = moneyOf(await page.getByTestId('grand-total').innerText())
  const customsDdp = await page.getByTestId('stage-customs').innerText()
  const taxDdp = await page.getByTestId('stage-tax').innerText()
  check('CIF+DDP: customs stage included', customsDdp.includes('\u2705'), customsDdp.replace(/\n/g, ' '))
  check('CIF+DDP: tax stage included with value', taxDdp.includes('\u2705') && moneyOf(taxDdp) > 0, taxDdp.replace(/\n/g, ' '))
  check('CIF+DDP: total > 0', ddpTotal > 0, String(ddpTotal))
  check('CIF+DDP: supplier panel shown', (await bodyText()).includes('\u4f9b\u5e94\u5546\u627f\u62c5\uff08\u4e0d\u5411\u5ba2\u6237\u6536\u8d39\uff09'))
  await shot('04-editor-ddp')

  await page.getByTestId('service-dap').click()
  await page.waitForTimeout(300)
  const dapTotal = moneyOf(await page.getByTestId('grand-total').innerText())
  check('CIF+DAP: total decreases', dapTotal < ddpTotal, `${dapTotal} < ${ddpTotal}`)
  check('CIF+DAP: customs stage excluded', (await page.getByTestId('stage-customs').innerText()).includes('\u274c'))
  check('CIF+DAP: tax stage excluded', (await page.getByTestId('stage-tax').innerText()).includes('\u274c'))
  check(
    'CIF+DAP: duty notice in not-covered block',
    (await bodyText()).includes('DAP\uff1a\u7f8e\u56fd\u8fdb\u53e3\u5173\u7a0e\u53ca\u8fdb\u53e3\u7a0e\u8d39\u7531\u4e70\u65b9\u627f\u62c5\uff0c\u672a\u8ba1\u5165\u672c\u62a5\u4ef7\u3002'),
  )

  /* 8. single-language preview */
  await page.getByTestId('service-ddp').click()
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: '\u9884\u89c8\u6587\u6863' }).click()
  const zhPreview = await previewText()
  const zhEnglishLeaks = ['FCL Quotation', 'Booking Fee', 'Port to Door', 'Included', 'Total Quote', 'Stage subtotal'].filter(
    (needle) => zhPreview.includes(needle),
  )
  check('ZH preview is Chinese-only (template text)', zhPreview.includes('\u6574\u67dc\u62a5\u4ef7\u5355') && zhEnglishLeaks.length === 0, zhEnglishLeaks.join(', '))
  await page.getByRole('button', { name: '\u5173\u95ed' }).click()
  await page.waitForTimeout(300)

  await langButton('en').click()
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Preview document' }).click()
  const enPreview = await previewText()
  const enChineseLeaks = ['\u6574\u67dc\u62a5\u4ef7\u5355', '\u8ba2\u8231\u8d39', '\u5df2\u6db5\u76d6', '\u4f9b\u5e94\u5546\u627f\u62c5', '\u73af\u8282\u5c0f\u8ba1'].filter((needle) =>
    enPreview.includes(needle),
  )
  check('EN preview is English-only (template text)', enPreview.includes('FCL Quotation') && enChineseLeaks.length === 0, enChineseLeaks.join(', '))
  await page.getByRole('button', { name: 'Close', exact: true }).last().click()
  await langButton('zh').click()
  await page.waitForTimeout(300)

  /* 9. save v1 + v2 */
  await page.getByTestId('save-quote').click()
  await page.waitForFunction(() => /#\/quotes\/[0-9a-f-]{36}/.test(location.hash), null, { timeout: 20000 })
  await page.waitForSelector('[data-testid="save-quote"]')
  await page.waitForTimeout(900)
  const quoteId = (await page.evaluate(() => location.hash)).split('/')[2]
  check('save navigates to quote detail and creates version', /[0-9a-f-]{36}/.test(quoteId), quoteId)

  await page.getByTestId('service-dap').click()
  await page.waitForTimeout(300)
  await page.getByTestId('save-quote').click()
  await page.waitForTimeout(2000)
  const timeline = await bodyText()
  check('version history contains v1 and v2', timeline.includes('v1') && timeline.includes('v2'))

  /* 10. list + exports */
  await page.goto(`${BASE}#/quotes`)
  await page.waitForSelector('table')
  check('quote list shows new quote', (await bodyText()).includes('Atlas Home Goods LLC'))
  await shot('05-list')

  await page.goto(`${BASE}#/quotes/${quoteId}`)
  await page.waitForSelector('[data-testid="export-excel"]')
  await page.waitForTimeout(600)
  const themeCount = await page.locator('[data-testid^="theme-"]').count()
  check('theme picker offers at least five styles', themeCount >= 5, String(themeCount))
  await page.getByTestId('theme-ivory-gold').click()
  await page.waitForTimeout(400)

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

  await langButton('en').click()
  await page.waitForTimeout(300)
  await downloadTo('export-excel', 'quote-en.xlsx')
  const enEditor = await bodyText()
  const zhLabels = ['\u5ba2\u6237\u4fe1\u606f', '\u8d27\u7269\u4fe1\u606f', '\u8d39\u7528\u660e\u7ec6', '\u5df2\u6db5\u76d6', '\u672a\u6db5\u76d6', '\u62a5\u4ef7\u6c47\u603b', '\u5bfc\u51fa\u6837\u5f0f']
  check('EN editor has no Chinese UI labels', zhLabels.every((label) => !enEditor.includes(label)), 'checked')
  await shot('06-editor-en')
  await langButton('zh').click()

  /* 11. version snapshot */
  await page.goto(`${BASE}#/quotes/${quoteId}/versions/1`)
  await page.waitForTimeout(2500)
  const versionText = await bodyText()
  check('version snapshot page shows locked state', versionText.includes('\u5df2\u9501\u5b9a') && versionText.includes('v1'))
  await shot('07-version')

  /* 12. mobile */
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${BASE}#/`)
  await page.waitForSelector('h1')
  await page.waitForTimeout(800)
  const dashOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check('mobile dashboard: no horizontal overflow', dashOverflow <= 2, String(dashOverflow))
  check('mobile: top nav visible', await page.locator('header').isVisible())
  await shot('08-mobile-dashboard')

  await page.goto(`${BASE}#/quotes/${quoteId}`)
  await page.waitForSelector('[data-testid="save-quote"]')
  await page.waitForTimeout(800)
  const editorOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  check('mobile editor: no horizontal overflow', editorOverflow <= 2, String(editorOverflow))
  await shot('09-mobile-editor')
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
