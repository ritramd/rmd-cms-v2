// Field styling from the product form design (1097:23091), shared by the product and category forms.

export const fieldLabelClass = 'font-inter text-xs font-bold tracking-[1.2px] text-ink uppercase'

export const fieldClass =
  'h-8 max-md:h-11 w-full rounded-lg border bg-surface-muted px-[13px] font-inter text-xs font-medium text-ink-black outline-none placeholder:text-control-border focus:ring-2'

export function fieldStateClass(invalid: boolean): string {
  return invalid
    ? 'border-critical-accent focus:ring-critical-accent/20'
    : 'border-control-border focus:border-action-hover focus:ring-action-hover/20'
}
