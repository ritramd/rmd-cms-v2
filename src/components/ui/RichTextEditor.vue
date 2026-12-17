<script setup lang="ts">
// Word processor for CMS-written HTML (TipTap): a toolbar like Google Docs above a sheet of paper.
// What it shows is what .rich-text (main.css) shows to the reader.
import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyleKit } from '@tiptap/extension-text-style'
import { Placeholder } from '@tiptap/extensions'
import StarterKit from '@tiptap/starter-kit'
import { EditorContent, useEditor } from '@tiptap/vue-3'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { shrinkImage } from '@/utils/imageShrink'

const props = defineProps<{
  label: string
  placeholder?: string
  disabled?: boolean
  /** Stores an image and returns its URL. */
  uploadImage: (image: Blob) => Promise<string>
}>()

/** HTML; empty string when there is nothing in it. */
const model = defineModel<string>({ required: true })
const uploading = defineModel<boolean>('uploading', { default: false })

const iconUrls = import.meta.glob<string>('@/assets/editor/*.svg', { eager: true, query: '?url', import: 'default' })
const iconUrl = (name: string) => iconUrls[`/src/assets/editor/${name}.svg`]

const notice = ref<string | null>(null)

const editor = useEditor({
  content: model.value,
  editable: !props.disabled,
  extensions: [
    StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, defaultProtocol: 'https' } }),
    TextStyleKit,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Image.configure({ inline: true, resize: { enabled: true, minWidth: 40, minHeight: 40, alwaysPreserveAspectRatio: true } }),
    TableKit,
    Placeholder.configure({ placeholder: props.placeholder ?? '' }),
  ],
  editorProps: {
    attributes: { 'aria-label': props.label, 'aria-multiline': 'true', role: 'textbox', class: 'rich-text' },
    handleKeyDown: (_view, event) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return false
      event.preventDefault()
      openLink()
      return true
    },
    handlePaste: (_view, event) => {
      const images = imagesIn(event.clipboardData)
      // Word also puts a picture of the copied text on the clipboard: with text in it, the HTML is what counts.
      const html = new DOMParser().parseFromString(event.clipboardData?.getData('text/html') ?? '', 'text/html')
      if (!images.length || html.body.textContent?.trim()) return false
      void addImages(images)
      return true
    },
    handleDrop: (view, event) => {
      const images = imagesIn(event.dataTransfer)
      if (!images.length) return false
      event.preventDefault()
      void addImages(images, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos)
      return true
    },
    transformPastedHTML: (html) => {
      notice.value = null
      // Images inside text from Word or Docs are files on that computer or links that expire.
      const doc = new DOMParser().parseFromString(html, 'text/html')
      const lost = [...doc.images].filter((img) => !/^https?:/i.test(img.src) || /googleusercontent\.com/i.test(img.src))
      if (!lost.length) return html
      lost.forEach((img) => img.remove())
      notice.value = `${lost.length} gambar tidak ikut tertempel. Salin gambarnya satu per satu, atau pakai tombol Gambar.`
      return doc.body.innerHTML
    },
  },
  onUpdate: ({ editor: current }) => (model.value = current.isEmpty ? '' : current.getHTML()),
})

watch(
  () => props.disabled,
  (disabled) => editor.value?.setEditable(!disabled, false),
)

// ── Images ──
const fileInput = ref<HTMLInputElement | null>(null)

const imagesIn = (data: DataTransfer | null) => [...(data?.files ?? [])].filter((file) => file.type.startsWith('image/'))

async function addImages(files: File[], at?: number) {
  if (uploading.value || !editor.value) return
  uploading.value = true
  notice.value = null
  if (at !== undefined) editor.value.commands.setTextSelection(at)
  try {
    for (const file of files) {
      const src = await props.uploadImage(await shrinkImage(file))
      if (!editor.value || editor.value.isDestroyed) return
      chainAfter().insertContent({ type: 'image', attrs: { src, alt: file.name.replace(/\.\w+$/, '') } }).run()
    }
  } catch (err) {
    notice.value = err instanceof Error ? err.message : 'Gagal mengunggah gambar.'
  } finally {
    uploading.value = false
  }
}

function onFiles(event: Event) {
  const input = event.target as HTMLInputElement
  void addImages([...(input.files ?? [])])
  input.value = ''
}

// ── Links ──
const linkOpen = ref(false)
const linkUrl = ref('')
const linkInput = ref<HTMLInputElement | null>(null)

async function openLink() {
  linkUrl.value = editor.value?.getAttributes('link').href ?? ''
  linkOpen.value = true
  await nextTick()
  linkInput.value?.focus()
}

function applyLink() {
  const current = editor.value
  if (!current) return
  const typed = linkUrl.value.trim()
  linkOpen.value = false
  if (!typed) {
    current.chain().focus().extendMarkRange('link').unsetLink().run()
    return
  }
  const href = /^(https?:|mailto:|tel:|\/)/i.test(typed) ? typed : `https://${typed}`
  if (current.state.selection.empty && !current.isActive('link')) {
    current.chain().focus().insertContent({ type: 'text', text: typed, marks: [{ type: 'link', attrs: { href } }] }).run()
  } else current.chain().focus().extendMarkRange('link').setLink({ href }).run()
}

// ── Toolbar ──
const FONTS = ['Arial', 'Georgia', 'Inter', 'Times New Roman', 'Courier New', 'Verdana']
const SIZES = [10, 12, 14, 16, 18, 20, 24, 30, 36, 48].map((size) => `${size}px`)
const DEFAULT_SIZE = '14px'

const chain = () => editor.value!.chain().focus()
/** For inserts: after what is selected, as a selected image would otherwise be replaced. */
const chainAfter = () => chain().setTextSelection(editor.value!.state.selection.to)

const block = computed({
  get: () => [1, 2, 3].find((level) => editor.value?.isActive('heading', { level })) ?? 0,
  set: (level) => (level ? chain().setHeading({ level: level as 1 | 2 | 3 }).run() : chain().setParagraph().run()),
})
const textStyle = computed(() => editor.value?.getAttributes('textStyle') ?? {})
const font = computed({
  get: () => String(textStyle.value.fontFamily ?? '').split(',')[0]!.replace(/["']/g, ''),
  set: (name) => (name ? chain().setFontFamily(name).run() : chain().unsetFontFamily().run()),
})
const size = computed({
  get: () => String(textStyle.value.fontSize ?? ''),
  set: (value) => (value ? chain().setFontSize(value).run() : chain().unsetFontSize().run()),
})
/** Colours from pasted text come as rgb(), which a colour input doesn't take. */
function toHex(color: unknown, fallback: string): string {
  if (/^#[0-9a-f]{6}$/i.test(String(color))) return String(color)
  const rgb = String(color).match(/^rgb\((\d+), ?(\d+), ?(\d+)\)$/)
  return rgb ? `#${rgb.slice(1).map((part) => Number(part).toString(16).padStart(2, '0')).join('')}` : fallback
}

interface Tool {
  icon: string
  label: string
  run: () => unknown
  active?: () => boolean
  disabled?: () => boolean
}

const is = (name: string | object) => () => editor.value?.isActive(name as string) ?? false
const history: Tool[] = [
  { icon: 'undo-2', label: 'Urungkan (Ctrl+Z)', run: () => chain().undo().run(), disabled: () => !editor.value?.can().undo() },
  { icon: 'redo-2', label: 'Ulangi (Ctrl+Y)', run: () => chain().redo().run(), disabled: () => !editor.value?.can().redo() },
]
const marks: Tool[] = [
  { icon: 'bold', label: 'Tebal (Ctrl+B)', run: () => chain().toggleBold().run(), active: is('bold') },
  { icon: 'italic', label: 'Miring (Ctrl+I)', run: () => chain().toggleItalic().run(), active: is('italic') },
  { icon: 'underline', label: 'Garis bawah (Ctrl+U)', run: () => chain().toggleUnderline().run(), active: is('underline') },
  { icon: 'strikethrough', label: 'Coret', run: () => chain().toggleStrike().run(), active: is('strike') },
]
const groups: Tool[][] = [
  [
    { icon: 'link', label: 'Tautan (Ctrl+K)', run: openLink, active: is('link') },
    { icon: 'image', label: 'Gambar', run: () => fileInput.value?.click(), disabled: () => uploading.value },
    {
      icon: 'table',
      label: 'Tabel',
      run: () => chainAfter().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
      disabled: () => is('table')(),
    },
  ],
  [
    { icon: 'text-align-start', label: 'Rata kiri', run: () => chain().setTextAlign('left').run(), active: is({ textAlign: 'left' }) },
    { icon: 'text-align-center', label: 'Rata tengah', run: () => chain().setTextAlign('center').run(), active: is({ textAlign: 'center' }) },
    { icon: 'text-align-end', label: 'Rata kanan', run: () => chain().setTextAlign('right').run(), active: is({ textAlign: 'right' }) },
    { icon: 'text-align-justify', label: 'Rata kiri-kanan', run: () => chain().setTextAlign('justify').run(), active: is({ textAlign: 'justify' }) },
  ],
  [
    { icon: 'list', label: 'Daftar poin', run: () => chain().toggleBulletList().run(), active: is('bulletList') },
    { icon: 'list-ordered', label: 'Daftar nomor', run: () => chain().toggleOrderedList().run(), active: is('orderedList') },
    {
      icon: 'list-indent-decrease',
      label: 'Naikkan tingkat daftar (Shift+Tab)',
      run: () => chain().liftListItem('listItem').run(),
      disabled: () => !editor.value?.can().liftListItem('listItem'),
    },
    {
      icon: 'list-indent-increase',
      label: 'Turunkan tingkat daftar (Tab)',
      run: () => chain().sinkListItem('listItem').run(),
      disabled: () => !editor.value?.can().sinkListItem('listItem'),
    },
  ],
  [
    { icon: 'quote', label: 'Kutipan', run: () => chain().toggleBlockquote().run(), active: is('blockquote') },
    { icon: 'minus', label: 'Garis pemisah', run: () => chain().setHorizontalRule().run() },
    { icon: 'remove-formatting', label: 'Hapus format', run: () => chain().unsetAllMarks().clearNodes().unsetTextAlign().run() },
  ],
]
const tableTools: { label: string; run: () => unknown }[] = [
  { label: '+ Baris', run: () => chain().addRowAfter().run() },
  { label: '+ Kolom', run: () => chain().addColumnAfter().run() },
  { label: 'Hapus baris', run: () => chain().deleteRow().run() },
  { label: 'Hapus kolom', run: () => chain().deleteColumn().run() },
  { label: 'Gabung / pisah sel', run: () => chain().mergeOrSplit().run() },
  { label: 'Hapus tabel', run: () => chain().deleteTable().run() },
]

const linkId = useId()
const toolClass =
  'flex size-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-canvas focus-visible:outline-2 focus-visible:outline-action-hover disabled:pointer-events-none disabled:opacity-30 max-md:size-11'
const selectClass =
  'h-8 shrink-0 rounded-md bg-transparent px-1.5 text-sm text-ink-black hover:bg-canvas focus-visible:outline-2 focus-visible:outline-action-hover max-md:h-11'
const textToolClass =
  'h-8 shrink-0 rounded-md px-2.5 text-xs font-semibold text-action-hover hover:bg-selected-bg focus-visible:outline-2 focus-visible:outline-action-hover max-md:h-11'
</script>

<template>
  <div v-if="editor" class="rounded-xl border border-line bg-canvas">
    <!-- Stays in view while the sheet scrolls (-top-5: over the padding of AppModal); one scrolling line on phones. -->
    <div class="sticky -top-5 z-10 rounded-t-xl border-b border-line bg-surface shadow-hairline">
      <fieldset
        :disabled="disabled"
        :aria-label="`Format ${label}`"
        class="flex min-w-0 items-center gap-x-0.5 gap-y-1 p-1.5 max-md:overflow-x-auto md:flex-wrap"
      >
        <template v-for="(group, g) in [history, null, marks, ...groups]" :key="g">
          <span v-if="g" class="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden="true" />
          <template v-if="group === null">
            <select v-model="block" aria-label="Gaya teks" title="Gaya teks" :class="selectClass">
              <option :value="0">Teks biasa</option>
              <option :value="1">Judul 1</option>
              <option :value="2">Judul 2</option>
              <option :value="3">Judul 3</option>
            </select>
            <select v-model="font" aria-label="Jenis huruf" title="Jenis huruf" :class="selectClass" class="w-32">
              <option value="">Standar</option>
              <option v-if="font && !FONTS.includes(font)" :value="font">{{ font }}</option>
              <option v-for="name in FONTS" :key="name" :value="name" :style="{ fontFamily: name }">{{ name }}</option>
            </select>
            <select v-model="size" aria-label="Ukuran huruf" title="Ukuran huruf" :class="selectClass">
              <option value="">{{ block ? 'Auto' : parseInt(DEFAULT_SIZE) }}</option>
              <option v-if="size && !SIZES.includes(size)" :value="size">{{ size }}</option>
              <option v-for="value in SIZES.filter((s) => block || s !== DEFAULT_SIZE)" :key="value" :value="value">{{ parseInt(value) }}</option>
            </select>
          </template>
          <template v-else>
            <!-- mousedown.prevent: the selection in the text stays. -->
            <button
              v-for="tool in group"
              :key="tool.icon"
              type="button"
              :title="tool.label"
              :aria-label="tool.label"
              :aria-pressed="tool.active?.()"
              :disabled="tool.disabled?.()"
              :class="[toolClass, tool.active?.() && 'bg-selected-bg ring-1 ring-selected-accent/40']"
              @mousedown.prevent
              @click="tool.run()"
            >
              <img :src="iconUrl(tool.icon)" alt="" class="size-[18px]" />
            </button>
            <template v-if="group === marks">
              <label :class="toolClass" class="relative focus-within:outline-2 focus-within:outline-action-hover" title="Warna teks">
                <img :src="iconUrl('baseline')" alt="" class="size-[18px]" />
                <span class="absolute bottom-1 h-[3px] w-[18px] rounded-full" :style="{ background: toHex(textStyle.color, '#111827') }" />
                <input
                  type="color"
                  aria-label="Warna teks"
                  class="absolute inset-0 cursor-pointer opacity-0"
                  :value="toHex(textStyle.color, '#111827')"
                  @change="chain().setColor(($event.target as HTMLInputElement).value).run()"
                />
              </label>
              <label :class="toolClass" class="relative focus-within:outline-2 focus-within:outline-action-hover" title="Warna latar teks">
                <img :src="iconUrl('highlighter')" alt="" class="size-[18px]" />
                <span class="absolute bottom-1 h-[3px] w-[18px] rounded-full" :style="{ background: toHex(textStyle.backgroundColor, '#ffff00') }" />
                <input
                  type="color"
                  aria-label="Warna latar teks"
                  class="absolute inset-0 cursor-pointer opacity-0"
                  :value="toHex(textStyle.backgroundColor, '#ffff00')"
                  @change="chain().setBackgroundColor(($event.target as HTMLInputElement).value).run()"
                />
              </label>
            </template>
          </template>
        </template>
      </fieldset>
      <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden @change="onFiles" />

      <div v-if="linkOpen" class="flex flex-wrap items-center gap-2 border-t border-line p-2">
        <label :for="linkId" class="text-xs font-semibold text-ink-black">Alamat tautan</label>
        <input
          :id="linkId"
          ref="linkInput"
          v-model="linkUrl"
          type="text"
          inputmode="url"
          placeholder="https://…"
          class="h-8 min-w-48 flex-1 rounded-md border border-control-border px-2 text-sm text-ink-black outline-none focus:border-action-hover max-md:h-11"
          @keydown.enter.prevent="applyLink"
          @keydown.esc.stop.prevent="linkOpen = false"
        />
        <button type="button" :class="textToolClass" @click="applyLink">{{ linkUrl.trim() || !editor.isActive('link') ? 'Terapkan' : 'Hapus tautan' }}</button>
        <button type="button" :class="textToolClass" @click="linkOpen = false">Batal</button>
      </div>
      <div v-if="editor.isActive('table')" class="flex items-center gap-1 border-t border-line p-1 max-md:overflow-x-auto md:flex-wrap">
        <button v-for="tool in tableTools" :key="tool.label" type="button" :disabled="disabled" :class="textToolClass" @mousedown.prevent @click="tool.run()">
          {{ tool.label }}
        </button>
      </div>
      <p v-if="uploading || notice" role="status" class="border-t border-line px-3 py-2 text-xs font-medium" :class="uploading ? 'text-info-text' : 'text-warning-text'">
        {{ uploading ? 'Mengunggah gambar…' : notice }}
      </p>
    </div>

    <div class="px-2 py-3 md:px-6 md:py-6">
      <EditorContent :editor="editor" class="mx-auto max-w-[816px] bg-surface font-sans shadow-card" />
    </div>
  </div>
</template>

<style scoped>
:deep(.ProseMirror) {
  min-height: 55vh;
  padding: 1.25rem 1rem;
  outline: none;
}
@media (width >= 48rem) {
  :deep(.ProseMirror) {
    padding: 3rem 4rem;
  }
}
:deep(p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: var(--color-control-border);
  pointer-events: none;
}
:deep(.ProseMirror-selectednode img),
:deep(img.ProseMirror-selectednode) {
  outline: 2px solid var(--color-selected-accent);
}
:deep(.selectedCell) {
  background: var(--color-selected-bg);
}
/* Images sit in a line of text, also inside TipTap's resize wrapper. */
:deep([data-resize-container]) {
  display: inline-flex !important;
  max-width: 100%;
}
:deep([data-resize-handle]) {
  z-index: 1;
  width: 12px;
  height: 12px;
  border: 2px solid var(--color-surface);
  border-radius: 9999px;
  background: var(--color-selected-accent);
  opacity: 0;
}
:deep([data-resize-container]:hover [data-resize-handle]),
:deep(.ProseMirror-selectednode [data-resize-handle]) {
  opacity: 1;
}
</style>
