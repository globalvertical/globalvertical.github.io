import ExcelJS from 'exceljs'

const file = '.tmp/downloads/quote-zh.xlsx'
const wb = new ExcelJS.Workbook()
await wb.xlsx.readFile(file)

const issues = []
console.log('SHEETS:', wb.worksheets.map((ws) => ws.name))
const sheet = wb.worksheets[0]
const sheet2 = wb.worksheets[1]

if (sheet.name !== '报价单') issues.push(`sheet1 name is ${sheet.name}`)
if (sheet2?.name !== '费用边界说明') issues.push(`sheet2 name is ${sheet2?.name}`)

for (const ws of wb.worksheets) {
  const widths = ws.columns.map((col) => col.width)
  if (widths.length !== 4 || widths.some((w) => w !== 65)) issues.push(`${ws.name}: widths ${widths}`)
  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    if (row.height !== 55) issues.push(`${ws.name} row ${rowNumber}: height ${row.height}`)
    for (let col = 1; col <= 4; col += 1) {
      const cell = row.getCell(col)
      if (!cell.value && !cell.isMerged) continue
      const a = cell.alignment || {}
      if (a.horizontal !== 'center' || a.vertical !== 'middle' || a.wrapText !== true) {
        issues.push(`${ws.name} ${rowNumber}:${col} alignment ${JSON.stringify(a)}`)
      }
    }
  })
  console.log(`${ws.name}: rows=${ws.rowCount} images=${ws.getImages().length} widths=${widths}`)
}

const allText = []
sheet.eachRow({ includeEmpty: true }, (row) => {
  for (let col = 1; col <= 4; col += 1) {
    const value = row.getCell(col).value
    if (value === null || value === undefined) continue
    if (typeof value === 'object' && value.richText) allText.push(value.richText.map((r) => r.text).join(''))
    else allText.push(String(value))
  }
})
const text = allText.join('\n')

const expected = [
  '整柜报价单',
  '环球沃客',
  '目的港交货费（DDC）',
  '交通缓解费（TMF / PierPass）',
  '清洁卡车费（CTF）',
  '基础拖车费（Line Haul）',
  '报关行代理费',
  'ISF 申报费',
  'USD',
  '供应商承担',
  '汇率 1 USD = 6.50 CNY',
]
const forbidden = ['GlobalVertical', 'Booking Fee', 'Destination THC', 'Included', 'Total Quote', 'Stage subtotal', 'Quotation']

for (const needle of expected) {
  const ok = text.includes(needle)
  console.log(ok ? 'FOUND   ' : 'MISSING ', needle)
  if (!ok) issues.push(`missing text: ${needle}`)
}
for (const needle of forbidden) {
  const present = text.includes(needle)
  console.log(present ? 'LEAK    ' : 'CLEAN   ', needle)
  if (present) issues.push(`unexpected text: ${needle}`)
}

console.log('logo images:', sheet.getImages().length)
if (sheet.getImages().length < 1) issues.push('logo image missing')

if (issues.length) {
  console.log('\nISSUES:', issues.length)
  issues.slice(0, 25).forEach((issue) => console.log(' -', issue))
  process.exitCode = 1
} else {
  console.log('\nEXCEL OK: 4x65 widths, 55 heights, centered + wrapped, logo, Chinese-only template text, USD amounts')
}
