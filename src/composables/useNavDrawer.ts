import { ref } from 'vue'

const open = ref(false)

/** The navigation drawer below the `lg` breakpoint: MobileTopBar opens it, NavDrawer shows it. */
export function useNavDrawer() {
  return {
    open,
    show: () => {
      open.value = true
    },
    hide: () => {
      open.value = false
    },
  }
}
