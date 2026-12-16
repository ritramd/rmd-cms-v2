<script setup lang="ts">
// Figma: "Alert" toaster (1097:13225 error, 1097:14012 success). Annotation: disappears after a few seconds.
// A popover, so it sits in the browser's top layer: otherwise an open dialog and its backdrop cover it.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import closeIcon from '@/assets/toast/close.svg'
import errorIcon from '@/assets/toast/error.svg'
import successIcon from '@/assets/toast/success.svg'

const props = withDefaults(
  defineProps<{
    variant?: 'error' | 'success'
    /** Auto-dismiss delay in ms; 0 keeps the toast open. */
    duration?: number
  }>(),
  { variant: 'error', duration: 5000 },
)

const message = defineModel<string | null>({ required: true })

let timer: ReturnType<typeof setTimeout> | undefined

watch(
  message,
  (value) => {
    clearTimeout(timer)
    if (value && props.duration > 0) timer = setTimeout(() => (message.value = null), props.duration)
  },
  { immediate: true },
)

const toast = ref<HTMLElement | null>(null)
// Post flush: the element is there. A new message also comes back on top of a dialog opened since the last one.
watch(
  [message, toast],
  ([value, element]) => {
    if (!value || !element?.showPopover) return
    if (element.matches(':popover-open')) element.hidePopover()
    element.showPopover()
  },
  { flush: 'post' },
)

// A modal dialog makes everything outside it unclickable: the click goes through to the backdrop, which would
// close the dialog. Take it here and close the toast instead.
function onDocumentClick(event: MouseEvent) {
  const element = toast.value
  if (!message.value || !element || element.contains(event.target as Node) || !document.querySelector('dialog:modal')) return
  const box = element.getBoundingClientRect()
  const inside =
    event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom
  if (!inside) return
  event.stopPropagation()
  event.preventDefault()
  message.value = null
}

onMounted(() => document.addEventListener('click', onDocumentClick, true))
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('click', onDocumentClick, true)
})
</script>

<template>
  <Transition
    enter-from-class="translate-y-2 opacity-0"
    enter-active-class="transition duration-200"
    leave-to-class="opacity-0"
    leave-active-class="transition duration-200"
  >
    <div
      v-if="message"
      ref="toast"
      popover="manual"
      :role="variant === 'error' ? 'alert' : 'status'"
      class="fixed top-6 right-4 bottom-auto left-4 z-50 flex w-auto gap-3 overflow-clip rounded-2xl bg-ink-black p-6 font-inter shadow-toast sm:left-auto sm:w-[360px] lg:top-[104px] lg:right-10"
    >
      <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/10">
        <img :src="variant === 'success' ? successIcon : errorIcon" alt="" />
      </span>
      <p class="min-w-0 flex-1 text-base font-bold text-white">{{ message }}</p>
      <button
        type="button"
        aria-label="Tutup"
        class="shrink-0 self-start rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        @click="message = null"
      >
        <img :src="closeIcon" alt="" />
      </button>
    </div>
  </Transition>
</template>
