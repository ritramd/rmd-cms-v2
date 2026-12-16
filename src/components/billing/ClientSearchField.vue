<script setup lang="ts">
// Client picker that filters as you type: staff choose from hundreds of clients (v1's was filterable too).
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { fieldClass, fieldStateClass } from '@/components/products/formStyles'
import AppIcon from '@/components/ui/AppIcon.vue'
import type { MineClient } from '@/types/salesVoucher'

const props = defineProps<{
  clients: MineClient[]
  /** Id of the field's label. */
  labelledby: string
}>()

/** Client id; 0 while none is chosen. */
const clientId = defineModel<number>({ required: true })

const MAX_SHOWN = 50

const listId = useId()
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement>()
const list = ref<HTMLElement | null>(null)
const open = ref(false)
const highlighted = ref(0)
/** What is in the field: the chosen client's name, or what is being typed. */
const text = ref('')
const typing = ref(false)

const chosenName = computed(() => props.clients.find((c) => c.id === clientId.value)?.name ?? '')
watch(chosenName, (name) => (text.value = name), { immediate: true })

const found = computed(() => {
  const query = typing.value ? text.value.trim().toLowerCase() : ''
  return query ? props.clients.filter((c) => c.name.toLowerCase().includes(query)) : props.clients
})
const options = computed(() => found.value.slice(0, MAX_SHOWN))

function show() {
  open.value = true
  highlighted.value = Math.max(0, options.value.findIndex((c) => c.id === clientId.value))
}

function onInput() {
  typing.value = true
  open.value = true
  highlighted.value = 0
}

function choose(client: MineClient) {
  clientId.value = client.id
  close()
}

/** Text that isn't a choice goes back to the chosen client, so the field never shows a client that isn't picked. */
function close() {
  open.value = false
  typing.value = false
  text.value = chosenName.value
}
watch(clientId, () => !typing.value && (text.value = chosenName.value))

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    if (!open.value) return show()
    const step = event.key === 'ArrowDown' ? 1 : -1
    const count = Math.max(options.value.length, 1)
    highlighted.value = (highlighted.value + step + count) % count
    list.value?.children[highlighted.value]?.scrollIntoView({ block: 'nearest' })
  } else if (event.key === 'Enter' && open.value) {
    // Not the form's submit while the list is open.
    event.preventDefault()
    const client = options.value[highlighted.value]
    if (client) choose(client)
  } else if (event.key === 'Escape' && open.value) {
    close()
  }
}

function onPointerDown(event: PointerEvent) {
  if (open.value && !root.value?.contains(event.target as Node)) close()
}
onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="relative">
    <input
      ref="input"
      v-model="text"
      type="text"
      role="combobox"
      autocomplete="off"
      placeholder="Cari nama client"
      aria-autocomplete="list"
      :aria-labelledby="labelledby"
      :aria-expanded="open"
      :aria-controls="listId"
      :aria-activedescendant="open && options.length ? `${listId}-${highlighted}` : undefined"
      :class="[fieldClass, fieldStateClass(false), 'h-10 pr-10 text-sm']"
      @focus="((input?.select(), show()))"
      @click="!open && show()"
      @input="onInput"
      @keydown="onKeydown"
      @keydown.tab="close"
    />
    <AppIcon
      name="line-select-chevron"
      class="pointer-events-none absolute top-1/2 right-[13px] -translate-y-1/2 transition-transform"
      :class="open && 'rotate-180'"
    />
    <div v-show="open" class="absolute inset-x-0 top-full z-20 mt-1 overflow-clip rounded-lg border border-line bg-surface text-sm shadow-popover">
      <ul :id="listId" ref="list" role="listbox" :aria-labelledby="labelledby" class="max-h-72 overflow-y-auto py-1">
        <li
          v-for="(client, i) in options"
          :id="`${listId}-${i}`"
          :key="client.id"
          role="option"
          :aria-selected="client.id === clientId"
          class="cursor-pointer px-3 py-2 max-md:py-3"
          :class="[i === highlighted ? 'bg-canvas' : '', client.id === clientId ? 'font-bold text-ink-black' : 'text-ink']"
          @mousedown.prevent
          @click="choose(client)"
          @mouseenter="highlighted = i"
        >
          {{ client.name }}
        </li>
      </ul>
      <p v-if="!options.length" class="px-3 py-4 text-center text-ink">
        {{ clients.length ? 'Tidak ada client yang cocok.' : 'Memuat daftar client…' }}
      </p>
      <p v-else-if="found.length > options.length" class="border-t border-line px-3 py-2 text-xs text-ink">
        {{ found.length - options.length }} client lain. Ketik nama untuk mencarinya.
      </p>
    </div>
  </div>
</template>
