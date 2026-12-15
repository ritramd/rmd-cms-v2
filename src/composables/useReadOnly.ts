// Whether the signed-in account may only look (v1 composables/useReadOnly.ts). Views use it to leave out the
// controls that change data; services/api.ts refuses the writes that are left.
import { readonly, ref, type Ref } from 'vue'
import { getSession, saveSession } from '@/services/auth'
import { isReadOnly, READ_ONLY_ROLE } from '@/utils/access'

const state = ref(false)

/** Shared by everything on screen, so it follows `markReadOnly` at once. Read again from the session on each use. */
export function useReadOnly(): Readonly<Ref<boolean>> {
  state.value = isReadOnly(getSession())
  return readonly(state)
}

/** The backend says this account became read-only after it signed in: remember it, and hide the controls now. */
export function markReadOnly(): void {
  const user = getSession()
  if (!user) return
  if (!isReadOnly(user)) saveSession({ ...user, subRole: `${user.subRole ?? ''},${READ_ONLY_ROLE}` })
  state.value = true
}
