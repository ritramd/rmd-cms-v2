<script setup lang="ts">
// Figma: aside.w-20 (1097:42242) and Live Preview header (1097:21688 / 1097:21476)
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import SidebarNavGroup from '@/components/layout/SidebarNavGroup.vue'
import SidebarSubGroup from '@/components/layout/SidebarSubGroup.vue'
import SidebarNavItem from '@/components/ui/SidebarNavItem.vue'
import SidebarSubItem from '@/components/ui/SidebarSubItem.vue'
import { useSidebarState } from '@/composables/useSidebarState'
import { isNavGroup, isNavSubGroup, navGroupLinks, visibleNavigation, type NavGroup, type NavSubGroup } from '@/config/navigation'
import { navTourId } from '@/config/tours'
import { getSession } from '@/services/auth'

const props = withDefaults(
  defineProps<{
    persist?: boolean
    /** Inside the navigation drawer, which has its own header: only the menu, and tapping a group just opens it. */
    embedded?: boolean
  }>(),
  {
    persist: true,
    embedded: false,
  },
)

const route = useRoute()
const router = useRouter()

const user = getSession()
const { openGroups, savedScrollTop, saveScrollTop, flush } = useSidebarState(user?.id ?? null, props.persist)
const navRef = ref<HTMLElement | null>(null)
/** Links and groups with a `visible` rule the user doesn't meet are left out. */
const entries = visibleNavigation(user)

const navPaths = entries.flatMap((entry) =>
  entry === 'divider' ? [] : isNavGroup(entry) ? navGroupLinks(entry).map((c) => c.to) : [entry.to],
)

// When in Live Preview mode, sidebar renders TopNavBar with back button
const isLivePreviewHeader = computed(() => route.path === '/live-preview')

// The most specific matching link wins, so /product/categories highlights "Kategori Produk", not "Atur Produk".
// When Live Preview entry point is from Daftar Vending, selected submenu remains /kelola-vending (Figma 1097:21680)
const activePath = computed(() => {
  if (
    route.path === '/live-preview' &&
    (route.query.from === 'daftar-vending' ||
      route.query.from === 'kelola-vending' ||
      route.query.entry === 'daftar-vending' ||
      (route.query.machine && route.query.from !== 'sidebar'))
  ) {
    return '/kelola-vending'
  }
  const matches = navPaths.filter((path) =>
    path === '/' ? route.path === '/' : route.path === path || route.path.startsWith(`${path}/`),
  )
  return matches.sort((a, b) => b.length - a.length)[0] ?? null
})

function isActive(path: string) {
  return activePath.value === path
}

function handleBack() {
  if (route.query.from === 'daftar-vending' || route.query.from === 'kelola-vending' || route.path === '/live-preview') {
    void router.push('/kelola-vending')
  } else if (window.history.length > 1) {
    router.back()
  } else {
    void router.push('/kelola-vending')
  }
}

const navGroups = entries.filter(isNavGroup)

function subGroupKey(group: NavGroup, sub: NavSubGroup) {
  return `${group.label}/${sub.label}`
}

function hasActiveLink(links: { to: string }[]) {
  return links.some((c) => isActive(c.to))
}

// Groups (and their sub groups) start expanded when one of their pages is open, while keeping persisted toggle state.
watch(
  activePath,
  () => {
    navGroups.forEach((group) => {
      if (hasActiveLink(navGroupLinks(group)) || (group.label === 'Kelola Vending' && route.path === '/live-preview')) {
        openGroups.value[group.label] = true
      } else if (openGroups.value[group.label] === undefined) {
        openGroups.value[group.label] = false
      }
      group.children.filter(isNavSubGroup).forEach((sub) => {
        const key = subGroupKey(group, sub)
        if (hasActiveLink(sub.children)) {
          openGroups.value[key] = true
        } else if (openGroups.value[key] === undefined) {
          openGroups.value[key] = false
        }
      })
    })
  },
  { immediate: true },
)

/** The menu tour explains the sidebar; in the drawer its marks would let it start on a phone. */
const tourId = (label: string) => (props.embedded ? undefined : navTourId(label))

function handleNavScroll() {
  const el = navRef.value
  // Avoid overwriting saved scroll when the sidebar is hidden (e.g. mobile lg:flex breakpoint).
  if (!el || el.clientHeight === 0) return
  saveScrollTop(el.scrollTop)
}

function flushScrollState() {
  const el = navRef.value
  if (el && el.clientHeight > 0 && (el.scrollTop > 0 || savedScrollTop.value !== null)) {
    saveScrollTop(el.scrollTop)
  }
  flush()
}

/** Back to where the menu was, or to the open page. Only works once the menu is on screen. */
function restoreScroll() {
  const el = navRef.value
  if (!el) return
  if (savedScrollTop.value !== null) {
    el.scrollTop = savedScrollTop.value
  } else {
    const activeEl = el.querySelector<HTMLElement>('[aria-current="page"]')
    activeEl?.scrollIntoView({ block: 'nearest' })
  }
}
defineExpose({ restoreScroll })

onMounted(() => {
  // The drawer is still closed at this point and calls it after opening.
  if (!props.embedded) restoreScroll()
  if (props.persist && typeof window !== 'undefined') {
    window.addEventListener('pagehide', flushScrollState)
  }
})

onBeforeUnmount(() => {
  if (props.persist && typeof window !== 'undefined') {
    window.removeEventListener('pagehide', flushScrollState)
  }
  flushScrollState()
})
</script>

<template>
  <aside class="flex flex-col bg-surface" :class="embedded ? 'w-full' : 'h-full w-64 border-r border-line'">
    <!-- Live Preview TopNavBar (Figma 1097:21688 / 1097:21476) -->
    <div
      v-if="isLivePreviewHeader && !embedded"
      class="flex h-[57px] shrink-0 items-center gap-4 border-b border-line-soft px-6 bg-surface"
    >
      <button
        type="button"
        class="flex size-8 items-center justify-center rounded-full text-ink hover:bg-surface-muted transition cursor-pointer"
        title="Kembali ke Daftar Vending"
        @click="handleBack"
      >
        <AppIcon name="arrow-back" class="size-5 text-ink-muted hover:text-ink-strong" />
      </button>
      <div class="h-6 w-px bg-line shrink-0" />
      <h2 class="text-base font-bold text-ink-strong truncate">Live Preview</h2>
    </div>

    <!-- Standard Brand Header -->
    <div
      v-else-if="!embedded"
      class="flex h-20 shrink-0 items-center gap-3 border-b border-line-soft px-8"
    >
      <span
        class="flex size-8 items-center justify-center rounded-lg bg-primary text-lg font-bold text-white drop-shadow-[0_0_10px_rgb(100_149_237/0.3)]"
        aria-hidden="true"
      >
        S
      </span>
      <span class="text-xl font-bold text-ink-strong">Smartven</span>
    </div>

    <nav ref="navRef" class="flex flex-1 flex-col gap-1 overflow-y-auto px-4 pt-6 pb-6" :class="embedded && 'overscroll-contain'" aria-label="Menu utama" @scroll="handleNavScroll">
      <template v-for="(entry, i) in entries" :key="i">
        <hr v-if="entry === 'divider'" class="border-line-soft" />
        <SidebarNavGroup
          v-else-if="isNavGroup(entry)"
          v-model:open="openGroups[entry.label]"
          :data-tour="tourId(entry.label)"
          :label="entry.label"
          :icon="entry.icon"
          :to="embedded ? undefined : entry.to"
        >
          <template v-for="child in entry.children" :key="isNavSubGroup(child) ? child.label : child.to">
            <SidebarSubGroup
              v-if="isNavSubGroup(child)"
              v-model:open="openGroups[subGroupKey(entry, child)]"
              :label="child.label"
              :active="hasActiveLink(child.children)"
            >
              <SidebarSubItem
                v-for="link in child.children"
                :key="link.to"
                :label="link.label"
                :to="link.to"
                :active="isActive(link.to)"
                :badge="link.badge?.(user)"
              />
            </SidebarSubGroup>
            <SidebarSubItem
              v-else
              :label="child.label"
              :to="child.to"
              :active="isActive(child.to)"
              :badge="child.badge?.(user)"
            />
          </template>
        </SidebarNavGroup>
        <SidebarNavItem
          v-else
          :label="entry.label"
          :icon="entry.icon"
          :to="entry.to"
          :active="isActive(entry.to)"
          :data-tour="tourId(entry.label)"
        />
      </template>
    </nav>
  </aside>
</template>
