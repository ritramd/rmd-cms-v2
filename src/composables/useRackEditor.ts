import { computed, ref, type Ref } from 'vue'
import type { TemplateSlot, TemplateSlotRow } from '@/types/planogramTemplate'

const MAX_UNDO = 50

/** What the next clicked slot receives: a product from the list, or the content of another slot. */
export type PendingPlacement = { kind: 'product'; id: number } | { kind: 'slot'; key: number }

/**
 * Arranging the slots of a template on the rack: placing, swapping, clearing and undoing. Dragging and clicking
 * both end here.
 * `defaultCapacity` fills in the capacity of a slot that had none when a product is put in it; `nextSlot` gives
 * the number of a slot added after another.
 */
export function useRackEditor(
  defaultCapacity: (row: TemplateSlotRow) => number | null,
  nextSlot: (slot: number) => number,
) {
  const rows: Ref<TemplateSlotRow[]> = ref([])
  const selectedKey = ref<number | null>(null)
  const pending = ref<PendingPlacement | null>(null)
  const selected = computed(() => rows.value.find((row) => row.key === selectedKey.value) ?? null)

  let nextKey = 1
  const toRow = (slot: Partial<TemplateSlot>): TemplateSlotRow => ({
    key: nextKey++,
    slot: slot.slot ?? null,
    product_id: slot.product_id ?? null,
    capacity: slot.capacity ?? null,
    promo_price: slot.promo_price ?? 0,
  })
  const find = (key: number) => rows.value.find((row) => row.key === key)
  const lastSlot = () => Math.max(0, ...rows.value.map((row) => row.slot ?? 0))

  // ── Undo ──
  const history = ref<string[]>([])
  let lastEdit = ''
  /** `edit` names the field being typed in: one undo step for the whole number, not one per digit. */
  function remember(edit = '') {
    if (edit && edit === lastEdit) return
    lastEdit = edit
    history.value.push(JSON.stringify(rows.value))
    if (history.value.length > MAX_UNDO) history.value.shift()
  }
  function undo() {
    const previous = history.value.pop()
    lastEdit = ''
    pending.value = null
    if (previous) rows.value = JSON.parse(previous) as TemplateSlotRow[]
  }

  // ── Reset ──
  /** The slots the editing started from: as opened, copied or last saved. */
  const start = ref('[]')
  const filled = (list: TemplateSlotRow[]) =>
    JSON.stringify(
      list
        .filter((row) => row.product_id !== null)
        .map((row) => [row.slot, row.product_id, row.capacity, row.promo_price ?? 0])
        .sort((a, b) => Number(a[0]) - Number(b[0])),
    )
  const canRestore = computed(() => filled(rows.value) !== filled(JSON.parse(start.value) as TemplateSlotRow[]))
  function markStart() {
    start.value = JSON.stringify(rows.value)
  }
  /** Drops every change since the start, as one step that can be undone. */
  function restoreStart() {
    remember()
    rows.value = JSON.parse(start.value) as TemplateSlotRow[]
    selectedKey.value = null
    pending.value = null
  }

  /** Opens other slots, such as those of another template; there is nothing to undo then. */
  function reset(slots: Partial<TemplateSlot>[]) {
    rows.value = slots.map(toRow)
    history.value = []
    lastEdit = ''
    selectedKey.value = null
    pending.value = null
    markStart()
  }

  /** Puts other slots on the rack as one step that can be undone, e.g. from an Excel file. */
  function replace(slots: Partial<TemplateSlot>[]) {
    remember()
    rows.value = slots.map(toRow)
    selectedKey.value = null
    pending.value = null
  }

  /** Empty places for slot numbers the rack doesn't have yet. Nothing gets saved, so it isn't an undo step. */
  function addEmpty(slots: number[]) {
    const present = new Set(rows.value.map((row) => row.slot))
    for (const slot of slots) if (!present.has(slot)) rows.value.push(toRow({ slot }))
  }

  // ── Arranging ──
  function place(key: number, productId: number | null) {
    const row = find(key)
    if (!row || row.product_id === productId) return
    remember()
    row.product_id = productId
    row.promo_price = 0 // it belonged to the product that was here
    if (productId !== null) row.capacity ??= defaultCapacity(row)
  }

  function swap(fromKey: number, toKey: number) {
    const from = find(fromKey)
    const to = find(toKey)
    if (!from || !to || from === to) return
    remember()
    const content = ({ product_id, capacity, promo_price }: TemplateSlotRow) => ({ product_id, capacity, promo_price })
    const moved = content(from)
    Object.assign(from, content(to))
    Object.assign(to, moved)
  }

  function put(key: number, placement: PendingPlacement) {
    pending.value = null
    if (placement.kind === 'product') place(key, placement.id)
    else swap(placement.key, key)
  }

  function update(key: number, change: Partial<TemplateSlotRow>) {
    const row = find(key)
    if (!row) return
    remember(`${key}:${Object.keys(change).join()}`)
    Object.assign(row, change)
  }

  function addSlots(slots: number[]) {
    remember()
    addEmpty(slots)
  }

  /** A copy in the first empty slot, or in a new one after the last. */
  function duplicate(key: number) {
    const source = find(key)
    if (!source) return
    remember()
    const { product_id, capacity, promo_price } = source
    const empty = rows.value
      .filter((row) => row.slot && !row.product_id)
      .sort((a, b) => Number(a.slot) - Number(b.slot))[0]
    if (empty) Object.assign(empty, { product_id, capacity, promo_price })
    else rows.value.push({ ...source, key: nextKey++, slot: nextSlot(lastSlot()) })
    selectedKey.value = empty?.key ?? nextKey - 1
  }

  function remove(key: number) {
    remember()
    rows.value = rows.value.filter((row) => row.key !== key)
    if (selectedKey.value === key) selectedKey.value = null
  }

  return {
    rows,
    selectedKey,
    selected,
    pending,
    canUndo: computed(() => history.value.length > 0),
    canRestore,
    markStart,
    restoreStart,
    reset,
    replace,
    addEmpty,
    undo,
    lastSlot,
    place,
    put,
    update,
    addSlots,
    duplicate,
    remove,
  }
}
