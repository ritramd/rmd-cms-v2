// Rekap Penjualan as a PDF for internal reports: the chart on screen, then the same table as the Excel file.
// jsPDF is loaded on first use: it's large and most visits never make a PDF.
import type { RecapExcelColumn } from '@/utils/recapExcel'
import { cmsFileName } from '@/utils/download'
import { formatRupiah, formatRupiahCompact } from '@/utils/format'
import { formatCount } from '@/utils/salesRecap'

const MARGIN = 14
const CHART_HEIGHT = 60
const BAR_ROW = 7

export interface RecapPdfChart {
  title: string
  /** "columns": periods from left to right; "bars": a ranking from top to bottom. */
  kind: 'columns' | 'bars'
  points: { label: string; value: number }[]
}

type Row<Key extends string> = Partial<Record<Key, string | number | null>>

export async function downloadRecapPdf<Key extends string>(options: {
  /** Name of the Excel file; the PDF gets the same one. */
  file: string
  title: string
  info: [string, string][]
  chart: RecapPdfChart
  columns: RecapExcelColumn<Key>[]
  rows: readonly Row<Key>[]
  total: Row<Key>
}): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const { chart, columns } = options
  const doc = new jsPDF()
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2
  let y = 18

  doc.setFont('helvetica', 'bold').setFontSize(16).text(options.title, MARGIN, y)
  doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(90)
  for (const [label, value] of options.info) {
    y += 5
    doc.text(`${label}: ${value}`, MARGIN, y)
  }

  y += 11
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(20).text(chart.title, MARGIN, y)
  doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(90).setDrawColor(210)
  y += 5
  // jsPDF's text color replaces the fill color, so every bar sets its own.
  const bar = (x: number, top: number, w: number, h: number) => doc.setFillColor(37, 99, 235).rect(x, top, w, h, 'F')
  const highest = Math.max(...chart.points.map((point) => point.value), 1)
  if (chart.kind === 'columns') {
    const left = MARGIN + 20
    const step = (width - 20) / chart.points.length
    const bottom = y + CHART_HEIGHT
    for (const part of [0, 0.5, 1]) {
      const lineY = bottom - CHART_HEIGHT * part
      doc.line(left, lineY, MARGIN + width, lineY)
      doc.text(formatRupiahCompact(highest * part), left - 2, lineY + 1, { align: 'right' })
    }
    const labelEvery = Math.ceil(chart.points.length / 8)
    chart.points.forEach(({ label, value }, i) => {
      const barWidth = Math.min(step * 0.8, 14)
      const center = left + step * (i + 0.5)
      const height = (value / highest) * CHART_HEIGHT
      if (value > 0) bar(center - barWidth / 2, bottom - height, barWidth, height)
      if (i % labelEvery === 0) doc.text(label, center, bottom + 4, { align: 'center' })
    })
    y = bottom + 11
  } else {
    const left = MARGIN + 62
    const room = width - 62 - 24
    for (const { label, value } of chart.points) {
      const [line] = doc.splitTextToSize(label, 58) as string[]
      doc.text(line, MARGIN, y + 4)
      const length = Math.max((value / highest) * room, 0.5)
      bar(left, y + 0.5, length, BAR_ROW - 2.5)
      doc.text(formatRupiahCompact(value), left + length + 2, y + 4)
      y += BAR_ROW
    }
    y += 5
  }

  const cell = (row: Row<Key>, column: RecapExcelColumn<Key>) => {
    const value = row[column.key]
    if (typeof value !== 'number') return value ?? ''
    return column.rupiah ? formatRupiah(value) : formatCount(value)
  }
  const line = (row: Row<Key>) => columns.map((column) => cell(row, column))
  const isNumber = (column: RecapExcelColumn<Key>) => typeof options.total[column.key] === 'number'
  autoTable(doc, {
    startY: y,
    margin: MARGIN,
    head: [columns.map((column) => column.header)],
    body: options.rows.map(line),
    foot: [line(options.total)],
    showFoot: 'lastPage',
    styles: { fontSize: 8, cellPadding: 1.8 },
    headStyles: { fillColor: [37, 99, 235] },
    footStyles: { fillColor: [241, 245, 249], textColor: 20 },
    columnStyles: Object.fromEntries(
      columns.flatMap((column, i) => (isNumber(column) ? [[i, { halign: 'right' as const }]] : [])),
    ),
    didParseCell: ({ section, column, cell: drawn }) => {
      if (section !== 'body' && isNumber(columns[column.index])) drawn.styles.halign = 'right'
    },
  })
  doc.save(cmsFileName(options.file.replace(/\.xlsx$/, '.pdf')))
}
