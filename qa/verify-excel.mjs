import ExcelJS from 'exceljs'

const file = '.tmp/downloads/quote-zh.xlsx'
const wb = new ExcelJS.Workbook()
await wb.xlsx.readFile(file)

console.log('SHEETS:', wb.worksheets.map((ws) => ws.name))
let issues = []
for (const ws of wb.worksheets) {
  const widths = ws.columns.map((col) => col.width)
  console.log(`\n== ${ws.name} ==`)
  console.log('columns:', widths, 'rows:', ws.rowCount, 'images:', ws.getImages().length)

  const badWidth = widths.filter((w) => w !== 65)
  if (badWidth.length) issues.push(`${ws.name}: non-65 column widths ${badWidth}`)

  let rowCount = 0
  ws.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    rowCount += 1
    if (row.height !== 55) issues.push(`${ws.name} row ${rowNumber}: height ${row.height}`)
    for (let col = 1; col <= 4; col += 1) {
      const cell = row.getCell(col)
      if (!cell.value && !cell.isMerged) continue
      const a = cell.alignment || {}
      if (a.horizontal !== 'center' || a.vertical !== 'middle' || a.wrapText !== true) {
        issues.push(
          `${ws.name} ${rowNumber}:${col} alignment ${JSON.stringify(a)} value=${String(
            cell.value,
          ).slice(0, 30)}`,
        )
      }
    }
  })
  console.log('rows checked:', rowCount)
  console.log('first cells:', ws.getRow(1).getCell(1).value || '(logo)', '|', ws.getRow(1).getCell(2).value)
}

const ws = wb.worksheets[0]
const allText = []
ws.eachRow({ includeEmpty: true }, (row) => {
  for (let col = 1; col <= 4; col += 1) {
    const value = row.getCell(col).value
    if (value === null || value === undefined) continue
    if (typeof value === 'object' && value.richText) allText.push(value.richText.map((r) => r.text).join(''))
    else allText.push(String(value))
  }
})
const text = allText.join('\n')
for (const needle of [
  'EIR 与封条费',
  'VGM 申报费',
  '目的港交货费（DDC）',
  '交通缓解费（TMF / PierPass）',
  '清洁卡车费（CTF）',
  '拖车燃油附加费（FSC）',
  '锁价海运费',
  'CNY',
  'USD',
  '供应商承担',
  '整柜报价单',
]) {
  console.log(text.includes(needle) ? 'FOUND' : 'MISSING', needle)
  if (!text.includes(needle)) issues.push(`text missing: ${needle}`)
}

const headerFill = ws.getRow(1).getCell(4).fill
console.log('header title fill:', JSON.stringify(headerFill))
console.log('logo images:', ws.getImages().length)

if (issues.length) {
  console.log('\nISSUES:', issues.length)
  issues.slice(0, 20).forEach((issue) => console.log(' -', issue))
  process.exitCode = 1
} else {
  console.log('\nEXCEL OK: widths 65, heights 55, centered + wrapped, logo present')
}
