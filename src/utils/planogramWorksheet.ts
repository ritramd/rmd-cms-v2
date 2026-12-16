// Worksheet (PDF) for whoever rearranges the machine, with v1's sections (utils/planogramWorksheet.ts): rack map,
// filling list, what to bring, what changes on the reference machine, and fields to fill in on site.
// jsPDF is loaded on first use: it's large and most visits never make a PDF.
import type { UserOptions } from 'jspdf-autotable'
import type { PlanogramItem } from '@/types/planogram'
import type { PlanogramTemplate } from '@/types/planogramTemplate'
import { machineTypeLabel } from '@/utils/planogramTemplate'

const MARGIN = 14
/** A4 is 297 mm high; a title below this would be left alone at the foot of the page. */
const LAST_TITLE_Y = 250
const PER_SHELF = 10

interface SlotContent {
  product: string
  capacity: number
}

/** Slots whose product or capacity differs between the machine and the template, in slot order. */
export function worksheetChanges(machine: readonly PlanogramItem[], template: PlanogramTemplate) {
  const names = new Map(template.products.map((product) => [product.id, product.name]))
  const before = new Map<number, SlotContent & { id: number }>()
  for (const { slot, product_id, product, capacity } of machine) {
    if (!before.has(slot)) before.set(slot, { id: product_id, product, capacity })
  }
  const after = new Map(
    template.slots.map((s) => [
      s.slot,
      { id: s.product_id, product: names.get(s.product_id) ?? `Produk #${s.product_id}`, capacity: s.capacity },
    ]),
  )
  const text = (content?: SlotContent) => (content ? `${content.product} (kap ${content.capacity})` : 'Kosong')
  return [...new Set([...before.keys(), ...after.keys()])]
    .sort((a, b) => a - b)
    .filter((slot) => {
      const a = before.get(slot)
      const b = after.get(slot)
      return a?.id !== b?.id || a?.capacity !== b?.capacity
    })
    .map((slot) => ({ slot, before: text(before.get(slot)), after: text(after.get(slot)) }))
}

/** `machine` is the reference machine's planogram, or null when there is none to compare with. */
export async function downloadPlanogramWorksheet(template: PlanogramTemplate, machine: PlanogramItem[] | null) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF()
  const products = new Map(template.products.map((product) => [product.id, product]))
  const slots = [...template.slots].sort((a, b) => a.slot - b.slot)
  let y = 18

  const table = (title: string, columns: string[], body: (string | number)[][], options: UserOptions = {}) => {
    if (y > LAST_TITLE_Y) {
      doc.addPage()
      y = 18
    }
    doc.setFontSize(12).setFont('helvetica', 'bold').text(title, MARGIN, y)
    autoTable(doc, {
      startY: y + 3,
      head: [columns],
      body,
      headStyles: { fillColor: [37, 99, 235] },
      styles: { fontSize: 8 },
      didDrawPage: (data) => {
        y = (data.cursor?.y ?? y) + 10
      },
      ...options,
    })
  }

  doc.setFontSize(16).setFont('helvetica', 'bold').text('Lembar Kerja Planogram', MARGIN, y)
  doc.setFontSize(10).setFont('helvetica', 'normal')
  for (const line of [
    `Template: ${template.name} / v${template.version}`,
    `Tipe mesin: ${machineTypeLabel(template.machineType)}   Mesin acuan: ${template.referenceMachine ?? '-'}`,
    `Diekspor: ${new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' })}`,
    'Mesin tujuan: ____________________   Petugas: ____________________',
  ]) {
    doc.text(line, MARGIN, (y += 6))
  }
  y += 10

  // The map has a line per shelf of the rack on screen; shelves without slots are left out.
  const bySlot = new Map(slots.map((slot) => [slot.slot, slot]))
  const shelves = [...new Set(slots.map((slot) => Math.floor((slot.slot - 1) / PER_SHELF)))]
  table(
    'Peta slot',
    Array<string>(PER_SHELF).fill(''),
    shelves.map((shelf) =>
      Array.from({ length: PER_SHELF }, (_, i) => {
        const slot = bySlot.get(shelf * PER_SHELF + i + 1)
        return slot ? `${slot.slot}\n${(products.get(slot.product_id)?.name ?? '').slice(0, 28)}` : ''
      }),
    ),
    { showHead: false, theme: 'grid', styles: { fontSize: 6, cellWidth: 18.2, minCellHeight: 14 } },
  )

  table(
    'Pengisian per slot',
    ['Slot', 'SKU', 'Produk', 'Kapasitas', 'Isi aktual', 'Cek'],
    slots.map((slot) => {
      const product = products.get(slot.product_id)
      return [slot.slot, product?.sku ?? '', product?.name ?? '', slot.capacity, '', '']
    }),
  )

  const needed = new Map<number, number>()
  for (const slot of slots) needed.set(slot.product_id, (needed.get(slot.product_id) ?? 0) + slot.capacity)
  table(
    'Barang yang dibawa (maksimal)',
    ['SKU', 'Produk', 'Jumlah'],
    [...needed].map(([id, count]) => [products.get(id)?.sku ?? '', products.get(id)?.name ?? '', count]),
  )

  if (machine) {
    const changes = worksheetChanges(machine, template)
    table(
      `Perubahan dari ${template.referenceMachine}`,
      ['Slot', 'Saat ini', 'Template', 'Selesai'],
      changes.length ? changes.map((c) => [c.slot, c.before, c.after, '']) : [['-', 'Tidak ada perubahan', '', '']],
    )
  }

  table(
    'Kebutuhan part (isi di lokasi)',
    ['Slot', 'Part', 'Jumlah', 'Catatan'],
    Array.from({ length: 4 }, () => ['', '', '', '']),
    { theme: 'grid', styles: { fontSize: 8, minCellHeight: 8 } },
  )
  table(
    'Verifikasi',
    ['Pemeriksaan', 'Ya / Tidak', 'Paraf'],
    [
      ['Susunan fisik sesuai template', '', ''],
      ['Sisa produk lama dicatat dan dipindahkan', '', ''],
      ['SKU dan jumlah isi aktual diperiksa', '', ''],
    ],
  )

  const name = template.name
    .replace(/[^\w\- ]+/g, '')
    .trim()
    .replace(/\s+/g, '_')
  doc.save(`Lembar_Kerja_${name || 'Template'}_v${template.version}.pdf`)
}
