/** Badge colours of a user's package, shared by the table and the phone cards. */
export function userRoleStyle(roleName: string): string {
  if (roleName === 'Priority') return 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-600/20'
  if (roleName === 'Pro') return 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20'
  return 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-600/10'
}
