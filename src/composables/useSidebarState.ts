import { ref, watch, type Ref } from 'vue'

const STORAGE_KEY = 'rmd_cms_sidebar_state'
const STORAGE_DEBOUNCE_MS = 150

interface SidebarPersistedState {
  ownerId: number | string | null
  scrollTop: number | null
  openGroups: Record<string, boolean>
}

let memoryState: SidebarPersistedState | null = null
let storageTimer: ReturnType<typeof setTimeout> | null = null

function sanitizeOpenGroups(raw: unknown): Record<string, boolean> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const result: Record<string, boolean> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'boolean') result[key] = value
  }
  return result
}

function readFromStorage(): SidebarPersistedState | null {
  try {
    if (typeof sessionStorage === 'undefined') return null
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SidebarPersistedState>
    return {
      ownerId: parsed.ownerId ?? null,
      scrollTop: typeof parsed.scrollTop === 'number' && Number.isFinite(parsed.scrollTop) ? parsed.scrollTop : null,
      openGroups: sanitizeOpenGroups(parsed.openGroups),
    }
  } catch {
    return null
  }
}

function writeToStorage(state: SidebarPersistedState): void {
  try {
    if (typeof sessionStorage === 'undefined') return
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

function ensureState(ownerId: number | string | null): SidebarPersistedState {
  if (!memoryState) {
    memoryState = readFromStorage() ?? { ownerId, scrollTop: null, openGroups: {} }
  }
  if (memoryState.ownerId !== ownerId) {
    memoryState = { ownerId, scrollTop: null, openGroups: {} }
    writeToStorage(memoryState)
  }
  return memoryState
}

/** Clears persisted sidebar scroll and expanded-group state (e.g. on logout). */
export function clearSidebarState(): void {
  if (storageTimer !== null) {
    clearTimeout(storageTimer)
    storageTimer = null
  }
  memoryState = null
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(STORAGE_KEY)
    }
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Persists sidebar scroll offset and expanded group state across route transitions.
 * DashboardLayout is mounted per page, so AppSidebar remounts on route changes.
 */
export function useSidebarState(ownerId: number | string | null, persist = true) {
  if (!persist) {
    const openGroups = ref<Record<string, boolean>>({})
    const savedScrollTop = ref<number | null>(null)
    return {
      openGroups,
      savedScrollTop,
      saveScrollTop(scrollTop: number) {
        savedScrollTop.value = scrollTop
      },
      flush() {},
    }
  }

  const initial = ensureState(ownerId)
  const openGroups: Ref<Record<string, boolean>> = ref({ ...initial.openGroups })
  const savedScrollTop = ref<number | null>(initial.scrollTop)

  function syncMemory() {
    memoryState = {
      ownerId,
      scrollTop: savedScrollTop.value,
      openGroups: { ...openGroups.value },
    }
  }

  function flush() {
    if (storageTimer !== null) {
      clearTimeout(storageTimer)
      storageTimer = null
    }
    syncMemory()
    if (memoryState) writeToStorage(memoryState)
  }

  function saveScrollTop(scrollTop: number) {
    savedScrollTop.value = scrollTop
    syncMemory()
    if (storageTimer !== null) clearTimeout(storageTimer)
    storageTimer = setTimeout(() => {
      storageTimer = null
      if (memoryState) writeToStorage(memoryState)
    }, STORAGE_DEBOUNCE_MS)
  }

  watch(
    openGroups,
    () => {
      syncMemory()
      if (memoryState) writeToStorage(memoryState)
    },
    { deep: true },
  )

  return {
    openGroups,
    savedScrollTop,
    saveScrollTop,
    flush,
  }
}
