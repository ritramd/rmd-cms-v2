// Rekap Penjualan tables as Excel files (v1 utils/recapExcel.ts): the rows on screen, all pages, with the report's
// filters above them. SheetJS is loaded on first use: it's large and most visits never touch a file.

export interface RecapExcelColumn<Key extends string = string> {
  header: string
  key: Key
  width: number
  /** Shown as rupiah; the cell stays a number. */
  rupiah?: boolean
}

type Row<Key extends string> = Partial<Record<Key, string | number | null>>

/** The lines above the table that say what the figures are about. */
export const recapExcelInfo = (
  startDate: string,
  endDate: string,
  loadedAt: string,
  extra: [string, string][] = [],
): [string, string][] => [
  ['Rentang tanggal', `${startDate} s/d ${endDate}`],
  ['Transaksi', 'Settlement (gross)'],
  ...extra,
  ['Zona waktu', Intl.DateTimeFormat().resolvedOptions().timeZone],
  ['Data dimuat', loadedAt],
]

export async function downloadRecapXlsx<Key extends string>(options: {
  file: string
  info: [string, string][]
  columns: RecapExcelColumn<Key>[]
  rows: readonly Row<Key>[]
  total: Row<Key>
}): Promise<void> {
  const XLSX = await import('xlsx')
  const { columns, rows, info } = options
  const line = (row: Row<Key>) => columns.map((column) => row[column.key] ?? '')
  const sheet = XLSX.utils.aoa_to_sheet([
    ...info,
    [],
    columns.map((column) => column.header),
    ...rows.map(line),
    line(options.total),
  ])
  const firstRow = info.length + 2 // after the empty line and the headers
  columns.forEach((column, c) => {
    if (!column.rupiah) return
    for (let r = firstRow; r <= firstRow + rows.length; r++) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })]
      if (cell?.t === 'n') cell.z = '"Rp"#,##0'
    }
  })
  sheet['!cols'] = columns.map((column) => ({ wch: column.width }))
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Rekap')
  XLSX.writeFile(book, options.file)
}
