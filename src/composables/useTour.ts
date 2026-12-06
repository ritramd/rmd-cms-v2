// Product tour state, shared app-wide. The server (/tours) is the source of truth; localStorage keeps a
// per-user copy so tours don't flash on load and still work while the API is unreachable.
import { computed, ref, shallowRef } from 'vue'
import { pageTour, sidebarTour, SIDEBAR_TOUR_KEY } from '@/config/tours'
import { getSession } from '@/services/auth'
import { completeTour, fetchTourState, resetTours, savePageToursEnabled } from '@/services/tours'
import type { TourDefinition, TourState, TourStep } from '@/types/tour'

const CACHE_PREFIX = 'rmd_cms_tour:'
/** How long a starting tour waits for its elements (pages render them after their data loads). */
const TARGET_WAIT_MS = 1500

const userId = ref<number | null>(null)
const completed = ref<Set<string>>(new Set())
const pageToursEnabled = ref(true)
let loading: Promise<void> | null = null

const active = shallowRef<TourDefinition | null>(null)
const stepIndex = ref(0)
/** Bumped to drop a tour that was still waiting for its elements. */
let startToken = 0
let lastRouteName = ''

/** The visible element marked `data-tour="<id>"`, if any. */
export function findTourTarget(id: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[data-tour="${CSS.escape(id)}"]`)
  return el && el.getClientRects().length > 0 ? el : null
}

function readCache(id: number): TourState | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + id)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TourState>
    return {
      completed: Array.isArray(parsed.completed) ? parsed.completed.filter((k) => typeof k === 'string') : [],
      pageToursEnabled: parsed.pageToursEnabled !== false,
    }
  } catch {
    return null
  }
}

function writeCache() {
  if (userId.value === null) return
  const state: TourState = { completed: [...completed.value], pageToursEnabled: pageToursEnabled.value }
  try {
    localStorage.setItem(CACHE_PREFIX + userId.value, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the server copy still applies.
  }
}

function apply(state: TourState) {
  completed.value = new Set(state.completed)
  pageToursEnabled.value = state.pageToursEnabled
}

/** Loads the signed-in user's state once (again after another user signs in). */
function ensureLoaded(): Promise<void> {
  const user = getSession()
  if (!user) return Promise.resolve()
  if (userId.value === user.id && loading) return loading
  userId.value = user.id
  apply(readCache(user.id) ?? { completed: [], pageToursEnabled: true })
  const id = user.id
  loading = fetchTourState()
    .then((state) => {
      if (userId.value !== id) return
      apply(state)
      writeCache()
    })
    .catch(() => {
      // API unreachable or without /tours yet: keep the local copy.
    })
  return loading
}

function markCompleted(key: string) {
  if (completed.value.has(key)) return
  completed.value = new Set([...completed.value, key])
  writeCache()
  void completeTour(key).catch(() => {
    // Kept locally; the tour won't come back on this browser.
  })
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Steps whose element is on the page, waiting a moment for elements that render late. */
async function availableSteps(steps: TourStep[]): Promise<TourStep[]> {
  const deadline = Date.now() + TARGET_WAIT_MS
  for (;;) {
    const found = steps.filter((step) => !step.target || findTourTarget(step.target))
    if (found.length === steps.length || Date.now() >= deadline) return found
    await sleep(100)
  }
}

/**
 * Starts `tour` with the steps whose elements exist (menus the user can't see are skipped). A mandatory
 * tour the user already finished (e.g. replayed from the help button) can be closed like any other.
 */
async function start(tour: TourDefinition): Promise<boolean> {
  const token = ++startToken
  active.value = null
  const steps = await availableSteps(tour.steps)
  if (token !== startToken || !steps.length) return false
  stepIndex.value = 0
  active.value = { ...tour, steps, mandatory: tour.mandatory && !completed.value.has(tour.key) }
  return true
}

/** Drops the running tour without marking it finished. */
function cancel() {
  startToken++
  active.value = null
}

function finish() {
  const tour = active.value
  if (!tour) return
  active.value = null
  markCompleted(tour.key)
  // Right after the first-visit menu tour, continue with the tour of the page the user is on.
  if (tour.key === SIDEBAR_TOUR_KEY) void autoStart(lastRouteName)
}

function next() {
  if (!active.value) return
  if (stepIndex.value >= active.value.steps.length - 1) finish()
  else stepIndex.value++
}

function back() {
  if (stepIndex.value > 0) stepIndex.value--
}

/** Close button / Escape: a skipped tour counts as seen. Mandatory tours can't be skipped. */
function skip() {
  if (active.value && !active.value.mandatory) finish()
}

/**
 * On every page: the menu tour until the user has finished it, then the page's own tour the first
 * time the page opens (unless page tours are switched off).
 */
async function autoStart(routeName: string): Promise<void> {
  lastRouteName = routeName
  await ensureLoaded()
  if (active.value || routeName !== lastRouteName || !getSession()) return
  if (!completed.value.has(SIDEBAR_TOUR_KEY)) {
    await start(sidebarTour(getSession()))
    return
  }
  const tour = pageTour(routeName)
  if (tour && pageToursEnabled.value && !completed.value.has(tour.key)) await start(tour)
}

/** Help button: this page's tour, or the menu tour on pages without one. */
async function replay(routeName: string): Promise<void> {
  lastRouteName = routeName
  await ensureLoaded()
  await start(pageTour(routeName) ?? sidebarTour(getSession()))
}

function setPageToursEnabled(enabled: boolean) {
  pageToursEnabled.value = enabled
  writeCache()
  void savePageToursEnabled(enabled).catch(() => {
    // Kept locally.
  })
}

/** "Ulangi semua panduan": forget finished tours and start over from the menu tour. */
async function resetAll(routeName: string): Promise<void> {
  await ensureLoaded()
  completed.value = new Set()
  pageToursEnabled.value = true
  writeCache()
  try {
    await resetTours()
  } catch {
    // Reset locally anyway.
  }
  cancel()
  await autoStart(routeName)
}

const currentStep = computed(() => active.value?.steps[stepIndex.value] ?? null)

export function useTour() {
  return {
    active,
    stepIndex,
    currentStep,
    pageToursEnabled: computed(() => pageToursEnabled.value),
    autoStart,
    replay,
    next,
    back,
    skip,
    cancel,
    setPageToursEnabled,
    resetAll,
  }
}
