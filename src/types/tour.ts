// Product tour (panduan): step-by-step tooltips anchored to elements marked with `data-tour="<id>"`.

/** Side of the highlighted element the tooltip sits on. */
export type TourPlacement = 'top' | 'bottom' | 'left' | 'right'

export interface TourStep {
  /** `data-tour` value of the element to highlight; without it the step shows centered on screen. */
  target?: string
  title: string
  description: string
  /** Preferred side; another side is used when this one doesn't fit on screen. */
  placement?: TourPlacement
}

export interface TourDefinition {
  /** Stored per user once finished, e.g. "sidebar" or "page:vending-sales". */
  key: string
  steps: TourStep[]
  /** Can't be closed, only finished (the first-visit sidebar tour). */
  mandatory?: boolean
}

/** GET /tours */
export interface TourState {
  completed: string[]
  pageToursEnabled: boolean
}
