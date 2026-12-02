declare module 'exceljs/dist/exceljs.min.js' {
  const ExcelJS: {
    Workbook: new () => {
      creator: string
      created: Date
      modified: Date
      addWorksheet: (name: string, options?: unknown) => any
      addImage: (options: { base64: string; extension: 'png' | 'jpeg' | 'gif' }) => number
      xlsx: { writeBuffer: () => Promise<ArrayBuffer> }
    }
  }
  export default ExcelJS
}
