<script setup lang="ts">
// Figma: aside.w-20 (1097:42242) and Live Preview header (1097:21688 / 1097:21476)
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/ui/AppIcon.vue'
import SidebarNavGroup from '@/components/layout/SidebarNavGroup.vue'
import SidebarSubGroup from '@/components/layout/SidebarSubGroup.vue'
import SidebarNavItem from '@/components/ui/SidebarNavItem.vue'
import SidebarSubItem from '@/components/ui/SidebarSubItem.vue'
import { useOnboarding } from '@/composables/useOnboarding'
import { isNavGroup, isNavSubGroup, navGroupLinks, navigation, type NavGroup, type NavSubGroup } from '@/config/navigation'
import { getSession } from '@/services/auth'

const route = useRoute()
const router = useRouter()
const { currentStep } = useOnboarding()

const user = getSession()
/** Links and groups with a `visible` rule the user doesn't meet are left out. */
const entries = navigation.filter((entry) => entry === 'divider' || !entry.visible || entry.visible(user))

const navPaths = navigation.flatMap((entry) =>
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

const navGroups = navigation.filter(isNavGroup)

function subGroupKey(group: NavGroup, sub: NavSubGroup) {
  return `${group.label}/${sub.label}`
}

function hasActiveLink(links: { to: string }[]) {
  return links.some((c) => isActive(c.to))
}

// Groups (and their sub groups) start expanded when one of their pages is open.
const openGroups = ref<Record<string, boolean>>(
  Object.fromEntries(
    navGroups.map((group) => [
      group.label,
      hasActiveLink(navGroupLinks(group)) || (group.label === 'Kelola Vending' && route.path === '/live-preview'),
    ]),
  ),
)

watch(
  activePath,
  () => {
    navGroups.forEach((group) => {
      if (hasActiveLink(navGroupLinks(group))) {
        openGroups.value[group.label] = true
      }
      group.children.filter(isNavSubGroup).forEach((sub) => {
        if (hasActiveLink(sub.children)) {
          openGroups.value[subGroupKey(group, sub)] = true
        }
      })
    })
  },
  { immediate: true },
)

watch(
  currentStep,
  (step) => {
    if (step === 'product_endorse_flashsale') {
      openGroups.value['Atur Promo'] = true
    }
  },
  { immediate: true },
)
</script>

<template>
  <aside class="flex h-full w-64 flex-col border-r border-line bg-surface">
    <!-- Live Preview TopNavBar (Figma 1097:21688 / 1097:21476) -->
    <div
      v-if="isLivePreviewHeader"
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
      v-else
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

    <nav class="flex flex-1 flex-col gap-1 overflow-y-auto px-4 pt-6 pb-6" aria-label="Menu utama">
      <template v-for="(entry, i) in entries" :key="i">
        <hr v-if="entry === 'divider'" class="border-line-soft" />
        <SidebarNavGroup
          v-else-if="isNavGroup(entry)"
          v-model:open="openGroups[entry.label]"
          :label="entry.label"
          :icon="entry.icon"
          :to="entry.to"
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
        <SidebarNavItem v-else :label="entry.label" :icon="entry.icon" :to="entry.to" :active="isActive(entry.to)" />
      </template>
    </nav>
  </aside>
</template>
