// Product tour (panduan): step-by-step tooltips anchored to elements marked with `data-tour="<id>"`.

/** Side of the highlighted element the tooltip sits on. */
export type TourPlacement = 'top' | 'bottom' | 'left' | 'right'

export interface TourStep {
  /** `data-tour` value of the element to highlight; without it the step shows centered on screen. */
  target?: string
  title: string
  description: string
  /** Phones, where lists are cards and some controls are elsewhere; `description` when left out. */
  phoneDescription?: string
  /** Preferred side; another side is used when this one doesn't fit on screen. */
  placement?: TourPlacement
  /** Page the step is on; the tour navigates there first (walkthroughs spanning pages). */
  route?: string
  /** Tour action the open page registered (useTourActions) to run first, e.g. opening a modal. */
  before?: string
}

export interface TourDefinition {
  /** Stored per user once finished, e.g. "sidebar" or "page:vending-sales". */
  key: string
  steps: TourStep[]
  /** Can't be closed, only finished (the first-visit sidebar tour). */
  mandatory?: boolean
  /** Other tours this one covers, marked finished when the user goes through to the last step. */
  alsoCompletes?: string[]
  /** Started automatically, the tour waits until at least one of these elements is on screen. */
  needs?: string[]
  /** Tour action (useTourActions) run when the tour ends, e.g. putting the page back as it was. */
  after?: string
}

/** GET /tours */
export interface TourState {
  completed: string[]
  pageToursEnabled: boolean
}
