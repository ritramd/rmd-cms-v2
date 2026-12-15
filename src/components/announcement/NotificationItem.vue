<script setup lang="ts">
// Figma: notification row in 1.2-D-Notification (1097:15553 low stock, 1097:15565 machine down).
// Same anatomy as AnnouncementItem; the subtitle is "<machine> - <accent>" with the accent tinted.
import { computed, useId } from 'vue'
import { useRouter } from 'vue-router'
import { icons, isFlippedGlyph, type IconName } from '@/assets/icons'
import chevronIcon from '@/assets/announcement/chevron.svg'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import type { AppNotification } from '@/types/notification'

const props = defineProps<{
  notification: AppNotification
  open: boolean
}>()

defineEmits<{
  toggle: []
  /** "Lihat detail" followed, so the panel can close. */
  navigate: []
}>()

const router = useRouter()
const bodyId = useId()

// A machine that is out is pink, a fault on it or low stock red, the rest (refunds) orange; a cleared error is lime.
type Tone = 'warning' | 'lowStock' | 'offline' | 'critical' | 'success'
const TONE_BY_TYPE: Record<string, Tone> = {
  low_stock: 'lowStock',
  machine_error: 'critical',
  machine_offline: 'offline',
  maintenance: 'offline',
  machine_error_cleared: 'success',
}
const tone = computed<Tone>(() => TONE_BY_TYPE[props.notification.type] ?? 'warning')
const tones: Record<Tone, { icon: IconName; tile: string; accent: string; tint: string }> = {
  warning: { icon: 'restock', tile: 'bg-warning-bg', accent: 'text-warning-text', tint: 'bg-warning-text' },
  lowStock: { icon: 'restock', tile: 'bg-critical-bg', accent: 'text-critical-text', tint: 'bg-critical-text' },
  offline: { icon: 'power-off', tile: 'bg-offline-bg', accent: 'text-offline-text', tint: 'bg-offline-text' },
  critical: { icon: 'release-alert', tile: 'bg-critical-bg', accent: 'text-critical-text', tint: 'bg-critical-text' },
  success: { icon: 'restart', tile: 'bg-online-bg', accent: 'text-online-text', tint: 'bg-online-text' },
}

/**
 * DATETIME columns hold WIB wall-clock time, but the API serialises them as if UTC
 * ("2026-11-21T21:57:33.000Z" means 21:57 WIB), so read the digits as +07:00.
 */
function parseWib(value: string): Date {
  return new Date(`${value.replace(' ', 'T').slice(0, 19)}+07:00`)
}

function timeAgo(value: string): string {
  const date = parseWib(value)
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000)
  if (Number.isNaN(minutes)) return ''
  if (minutes < 1) return 'Baru saja'
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days} hari lalu`
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

const machine = computed(() => props.notification.metadata?.vmcode ?? '')
const accent = computed(() => {
  const { type, metadata, created_at } = props.notification
  if (type === 'low_stock' && typeof metadata?.stockPercentage === 'number') {
    return `Sisa ${metadata.stockPercentage}%`
  }
  return timeAgo(created_at)
})

const LOG_ERROR_TYPES = new Set(['machine_offline', 'machine_error', 'machine_error_cleared'])

/** Only link to pages that exist in v2; others (e.g. ticketing) would land on the not-migrated page. */
const detailLink = computed(() => {
  const { type, action_url: url } = props.notification
  // Backend currently stores "/" for machine_offline notifications; route machine alerts to Log Error instead.
  if (LOG_ERROR_TYPES.has(type) && (!url || url === '/' || url.startsWith('/?'))) {
    return machine.value ? `/log-error/${encodeURIComponent(machine.value)}` : '/log-error'
  }
  if (!url || !url.startsWith('/')) return null
  return router.resolve(url).name === 'not-migrated' ? null : url
})
</script>

<template>
  <li>
    <button
      type="button"
      class="flex w-full gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-action-hover"
      :class="open ? 'items-start' : 'items-center'"
      :aria-expanded="open"
      :aria-controls="bodyId"
      @click="$emit('toggle')"
    >
      <span class="flex shrink-0 rounded-lg px-2 py-[13px]" :class="tones[tone].tile">
        <TintedIcon
          :src="icons[tones[tone].icon]"
          :color="tones[tone].tint"
          class="size-3.5"
          :class="isFlippedGlyph(tones[tone].icon) && '-scale-y-100'"
        />
      </span>
      <span class="flex min-w-0 flex-1 flex-col">
        <span class="flex items-center gap-1.5 text-sm font-bold text-ink-black">
          <span v-if="!notification.is_read" class="size-1.5 shrink-0 rounded-full bg-action" title="Belum dibaca" />
          <span :class="!open && 'truncate'">{{ notification.title }}</span>
        </span>
        <span class="truncate text-xs text-ink">
          <template v-if="machine">{{ machine }} - </template>
          <span :class="tones[tone].accent">{{ accent }}</span>
        </span>
      </span>
      <img
        :src="chevronIcon"
        alt=""
        class="shrink-0 transition-transform"
        :class="open ? '-rotate-90' : 'rotate-90'"
      />
    </button>
    <!-- Sits under the title column: tile (30px) + gap (12px). -->
    <div v-if="open" :id="bodyId" class="mt-2 mr-11 ml-[42px] flex flex-col items-start gap-2 text-sm text-black/85">
      <p>{{ notification.message }}</p>
      <RouterLink
        v-if="detailLink"
        :to="detailLink"
        class="font-bold text-action-hover hover:underline"
        @click="$emit('navigate')"
      >
        Lihat detail
      </RouterLink>
    </div>
  </li>
</template>
