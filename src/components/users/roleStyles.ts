/** Badge colours of a user's package, shared by the table and the phone cards. */
export function userRoleStyle(roleName: string): string {
  if (roleName === 'Priority') return 'bg-info-bg text-info-text ring-1 ring-inset ring-info-accent/50'
  if (roleName === 'Pro') return 'bg-selected-bg text-selected-text ring-1 ring-inset ring-selected-accent/30'
  return 'bg-canvas text-ink-black ring-1 ring-inset ring-neutral-accent/30'
}
