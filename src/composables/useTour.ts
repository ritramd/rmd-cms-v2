// Product tour state, shared app-wide. The server (/tours) is the source of truth; localStorage keeps a
// per-user copy so tours don't flash on load and still work while the API is unreachable.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useNavDrawer } from '@/composables/useNavDrawer'
import { pageTour, sidebarTour, SIDEBAR_TOUR_KEY } from '@/config/tours'
import { router } from '@/router'
import { getSession } from '@/services/auth'
import { completeTour, fetchTourState, resetTours, savePageToursEnabled } from '@/services/tours'
import type { TourDefinition, TourState, TourStep } from '@/types/tour'

const { open: drawerOpen } = useNavDrawer()

const CACHE_PREFIX = 'rmd_cms_tour:'
/** How long a step waits for its element (pages render them after their data loads, modals open). */
const TARGET_WAIT_MS = 1500
/** How long a step waits for the page that registers its `before` action to mount. */
const ACTION_WAIT_MS = 2500

const userId = ref<number | null>(null)
const completed = ref<Set<string>>(new Set())
const pageToursEnabled = ref(true)
let loading: Promise<void> | null = null

const active = shallowRef<TourDefinition | null>(null)
const stepIndex = ref(0)
/** False while a step is being prepared (navigating, running its action, waiting for its element). */
const ready = ref(false)
/** Bumped to drop a tour or step still being prepared. */
let token = 0
let lastRouteName = ''
/** The path the running tour is on; leaving it any other way (e.g. browser back) ends the tour. */
let tourPath = ''

/** Completions and the page tour switch not yet saved on the server; sent again on the next load. */
const pendingKeys = ref<Set<string>>(new Set())
let pendingPageTours: boolean | null = null

/**
 * A step action: prepares the screen for its step. Returning false means the step doesn't apply right
 * now (e.g. there is no flashsale to open), and the tour leaves it out.
 */
export type TourAction = () => boolean | void | Promise<boolean | void>

/** Page-registered actions, by name (TourStep.before, TourDefinition.after). */
const actions = new Map<string, TourAction>()

/** The visible element marked `data-tour="<id>"`, if any. */
export function findTourTarget(id: string): HTMLElement | null {
  const el = document.querySelector<HTMLElement>(`[data-tour="${CSS.escape(id)}"]`)
  return el && el.getClientRects().length > 0 ? el : null
}

/** Registers step actions while the calling page is mounted, e.g. `{ 'flashsale:add-modal': openAddModal }`. */
export function useTourActions(handlers: Record<string, TourAction>) {
  onMounted(() => Object.entries(handlers).forEach(([name, handler]) => actions.set(name, handler)))
  onBeforeUnmount(() =>
    Object.entries(handlers).forEach(([name, handler]) => {
      if (actions.get(name) === handler) actions.delete(name)
    }),
  )
}

/** The localStorage copy: the last known state plus what still has to reach the server. */
interface TourCache extends TourState {
  pending: string[]
  pendingPageTours: boolean | null
}

const stringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((k): k is string => typeof k === 'string') : []

function readCache(id: number): TourCache | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + id)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<TourCache>
    return {
      completed: stringList(parsed.completed),
      pageToursEnabled: parsed.pageToursEnabled !== false,
      pending: stringList(parsed.pending),
      pendingPageTours: typeof parsed.pendingPageTours === 'boolean' ? parsed.pendingPageTours : null,
    }
  } catch {
    return null
  }
}

function writeCache() {
  if (userId.value === null) return
  const state: TourCache = {
    completed: [...completed.value],
    pageToursEnabled: pageToursEnabled.value,
    pending: [...pendingKeys.value],
    pendingPageTours,
  }
  try {
    localStorage.setItem(CACHE_PREFIX + userId.value, JSON.stringify(state))
  } catch {
    // Storage full or blocked: the server copy still applies.
  }
}

/** Applies a state, keeping changes the server hasn't received yet on top of it. */
function apply(state: TourState) {
  completed.value = new Set([...state.completed, ...pendingKeys.value])
  pageToursEnabled.value = pendingPageTours ?? state.pageToursEnabled
}

function sendCompletion(key: string) {
  completeTour(key)
    .then(() => {
      pendingKeys.value = new Set([...pendingKeys.value].filter((k) => k !== key))
      writeCache()
    })
    .catch(() => {
      // Still pending: kept locally and sent again on the next load.
    })
}

function sendPageToursEnabled(enabled: boolean) {
  savePageToursEnabled(enabled)
    .then(() => {
      if (pendingPageTours === enabled) pendingPageTours = null
      writeCache()
    })
    .catch(() => {
      // Still pending: sent again on the next load.
    })
}

/** Loads the signed-in user's state once (again after another user signs in). */
function ensureLoaded(): Promise<void> {
  const user = getSession()
  if (!user) return Promise.resolve()
  if (userId.value === user.id && loading) return loading
  userId.value = user.id
  const cache = readCache(user.id)
  pendingKeys.value = new Set(cache?.pending ?? [])
  pendingPageTours = cache?.pendingPageTours ?? null
  apply(cache ?? { completed: [], pageToursEnabled: true })
  const id = user.id
  loading = fetchTourState()
    .then((state) => {
      if (userId.value !== id) return
      apply(state)
      writeCache()
      const missing = new Set(state.completed)
      pendingKeys.value.forEach((key) => (missing.has(key) ? null : sendCompletion(key)))
      if (pendingPageTours !== null && pendingPageTours !== state.pageToursEnabled) {
        sendPageToursEnabled(pendingPageTours)
      }
    })
    .catch(() => {
      // API unreachable or without /tours yet: keep the local copy.
    })
  return loading
}

function markCompleted(key: string) {
  if (completed.value.has(key)) return
  completed.value = new Set([...completed.value, key])
  pendingKeys.value = new Set([...pendingKeys.value, key])
  writeCache()
  sendCompletion(key)
}

/** Polls `find` until it returns something or `timeoutMs` passes. */
async function waitFor<T>(find: () => T | null, timeoutMs: number): Promise<T | null> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const found = find()
    if (found || Date.now() >= deadline) return found
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
}

const changesScreen = (step: TourStep) => Boolean(step.route || step.before)

/**
 * Drops steps whose element isn't on the page (menus the user can't see, empty lists), waiting a moment
 * for late elements. Steps from the first one that navigates or runs an action on are kept: their
 * elements only appear once the tour gets there.
 */
async function availableSteps(steps: TourStep[]): Promise<TourStep[]> {
  const firstChange = steps.findIndex(changesScreen)
  const head = firstChange === -1 ? steps : steps.slice(0, firstChange)
  const tail = firstChange === -1 ? [] : steps.slice(firstChange)
  const present = () => head.filter((step) => !step.target || findTourTarget(step.target))
  await waitFor(() => (present().length === head.length ? true : null), TARGET_WAIT_MS)
  return [...present(), ...tail]
}

/**
 * Shows step `index`: navigates to its page and runs its action first when it has them. A step whose
 * action says it doesn't apply is left out, and the tour moves on in `direction`.
 */
async function goTo(index: number, direction: 1 | -1 = 1) {
  const tour = active.value
  if (!tour) return
  const mine = ++token
  ready.value = false
  stepIndex.value = index
  const step = tour.steps[index]
  if (step.route && router.currentRoute.value.path !== step.route) {
    tourPath = step.route
    await router.push(step.route)
    if (mine !== token) return
  }
  if (step.before) {
    const name = step.before
    const action = await waitFor(() => actions.get(name) ?? null, ACTION_WAIT_MS)
    if (mine !== token) return
    const applies = await action?.()
    if (mine !== token || active.value !== tour) return
    if (applies === false) {
      const steps = tour.steps.filter((_, i) => i !== index)
      active.value = { ...tour, steps }
      if (!steps.length) cancel()
      else if (direction === 1 && index >= steps.length) finish(true)
      else void goTo(direction === 1 || index === 0 ? index : index - 1, index === 0 ? 1 : direction)
      return
    }
    await nextTick()
  }
  if (step.target) {
    const target = step.target
    await waitFor(() => findTourTarget(target), TARGET_WAIT_MS)
  }
  // Missing element: the step still shows, centered.
  if (mine === token && active.value === tour) ready.value = true
}

/** started; skipped: nothing of it applies on this screen; superseded: another tour or a navigation took over. */
type StartResult = 'started' | 'skipped' | 'superseded'

/**
 * Starts `tour` with the steps that apply to this user. A mandatory tour the user already finished
 * (e.g. replayed from the help button) can be closed like any other. Started automatically, a tour
 * whose `needs` elements are all missing waits for a later visit instead of running (and counting as
 * seen) without them, e.g. the menu tour on a screen too narrow for the sidebar. The same goes while the
 * navigation drawer covers the page.
 */
async function start(tour: TourDefinition, auto = false): Promise<StartResult> {
  const mine = ++token
  active.value = null
  ready.value = false
  tourPath = router.currentRoute.value.path
  const steps = await availableSteps(tour.steps)
  if (mine !== token || router.currentRoute.value.path !== tourPath) return 'superseded'
  if (!steps.length) return 'skipped'
  if (auto && drawerOpen.value) return 'skipped'
  if (auto && tour.needs && !tour.needs.some((id) => findTourTarget(id))) return 'skipped'
  active.value = { ...tour, steps, mandatory: tour.mandatory && !completed.value.has(tour.key) }
  await goTo(0)
  return 'started'
}

/** Drops the running tour without marking it finished. */
function cancel() {
  token++
  ready.value = false
  active.value = null
}

/** Ends the tour as seen. `alsoCompletes` only counts when the user went through to the last step. */
function finish(throughToEnd: boolean) {
  const tour = active.value
  if (!tour) return
  cancel()
  markCompleted(tour.key)
  if (throughToEnd) tour.alsoCompletes?.forEach(markCompleted)
  if (tour.after) void actions.get(tour.after)?.()
  // Right after the first-visit menu tour, continue with the tour of the page the user is on.
  if (tour.key === SIDEBAR_TOUR_KEY) void autoStart(lastRouteName)
}

function next() {
  if (!active.value || !ready.value) return
  if (stepIndex.value >= active.value.steps.length - 1) finish(true)
  else void goTo(stepIndex.value + 1, 1)
}

function back() {
  if (ready.value && stepIndex.value > 0) void goTo(stepIndex.value - 1, -1)
}

/** Close button / Escape: a skipped tour counts as seen. Mandatory tours can't be skipped. */
function skip() {
  if (active.value && !active.value.mandatory) finish(false)
}

/**
 * On every page: the menu tour until the user has finished it, then the page's own tour the first
 * time the page opens (unless page tours are switched off).
 */
async function autoStart(routeName: string): Promise<void> {
  lastRouteName = routeName
  await ensureLoaded()
  if (active.value || routeName !== lastRouteName || !getSession()) return
  // The menu tour comes first; while the sidebar isn't on screen it waits and the page tour may run.
  if (!completed.value.has(SIDEBAR_TOUR_KEY)) {
    const result = await start(sidebarTour(getSession()), true)
    if (result !== 'skipped') return
  }
  const tour = pageTour(routeName)
  if (tour && pageToursEnabled.value && !completed.value.has(tour.key)) await start(tour, true)
}

/**
 * After navigation: a tour the user left (browser back, a link) ends, and so does one still starting
 * for the previous page; then the new page's tour may start.
 */
function onRouteChange(path: string, routeName: string, isPublic: boolean) {
  if (path !== tourPath) cancel()
  if (!isPublic && routeName) void autoStart(routeName)
}

/** A walkthrough offered after an action (e.g. the first product saved), once, unless tours are off. */
async function offer(tour: TourDefinition): Promise<void> {
  await ensureLoaded()
  if (active.value || !pageToursEnabled.value || completed.value.has(tour.key)) return
  await start(tour)
}

/** Help button: this page's tour, or the menu tour on pages without one. */
async function replay(routeName: string): Promise<void> {
  lastRouteName = routeName
  await ensureLoaded()
  await start(pageTour(routeName) ?? sidebarTour(getSession()))
}

function setPageToursEnabled(enabled: boolean) {
  pageToursEnabled.value = enabled
  pendingPageTours = enabled
  writeCache()
  sendPageToursEnabled(enabled)
}

/** "Ulangi semua panduan": forget finished tours and start over from the menu tour. */
async function resetAll(routeName: string): Promise<void> {
  await ensureLoaded()
  completed.value = new Set()
  pageToursEnabled.value = true
  pendingKeys.value = new Set()
  pendingPageTours = null
  writeCache()
  try {
    await resetTours()
  } catch {
    // Reset locally anyway.
  }
  cancel()
  await autoStart(routeName)
}

/** The step on screen; null while none is (no tour, or the next step is still being prepared). */
const currentStep = computed(() => (ready.value ? (active.value?.steps[stepIndex.value] ?? null) : null))

export function useTour() {
  return {
    active,
    stepIndex,
    currentStep,
    pageToursEnabled: computed(() => pageToursEnabled.value),
    onRouteChange,
    offer,
    replay,
    next,
    back,
    skip,
    setPageToursEnabled,
    resetAll,
  }
}
