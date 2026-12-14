import type { IconName } from '@/assets/icons'

/** One pill of FilterTabs. */
export interface FilterTab {
  id: string
  label: string
  /** Left out while unknown. */
  count?: number
  /** Colour while not selected. */
  tone?: 'danger' | 'warning' | 'success'
}

/** One row of an ActionSheet, the list behind a card's ⋮ on phones. */
export interface SheetAction {
  key: string
  label: string
  icon: IconName
  /** Opens this page instead of emitting `select`. */
  to?: string
  /** Destructive: shown in red. */
  danger?: boolean
}
