<script setup lang="ts">
// Figma: Profile Menu Dropdown (1097:12648) & User Avatar Trigger
// Legacy parity: rmd-cms promptGlobalLogout.ts & drawer-menu.vue
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { icons } from '@/assets/icons'
import UserAvatar from '@/components/layout/UserAvatar.vue'
import ChangePasswordModal from '@/components/profile/ChangePasswordModal.vue'
import ProfileMenuPanel from '@/components/profile/ProfileMenuPanel.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppToast from '@/components/ui/AppToast.vue'
import TintedIcon from '@/components/ui/TintedIcon.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { useNavDrawer } from '@/composables/useNavDrawer'
import { useTour } from '@/composables/useTour'
import { getSession } from '@/services/auth'
import { logoutUser } from '@/services/user'
import { formatSubscriptionDate } from '@/utils/format'

const props = withDefaults(
  defineProps<{
    src?: string
    name?: string
    shape?: 'square' | 'round'
    align?: 'right' | 'left'
    /** 'drawer': a row with name and package plus "Keluar", in the navigation drawer; the menu is a sheet. */
    variant?: 'popover' | 'drawer'
  }>(),
  {
    src: undefined,
    name: undefined,
    shape: 'square',
    align: 'right',
    variant: 'popover',
  },
)

// Active user session
const user = getSession()

// Computed display labels
const displayName = computed(() => props.name || user?.name || '-')
const packageName = computed(() => user?.package || '-')
const formattedEndDate = computed(() => formatSubscriptionDate(user?.subscription_end_date))

// Dropdown & modal states
const menuOpen = ref(false)
const showChangePassword = ref(false)
const showLogoutConfirm = ref(false)
const loggingOut = ref(false)
const toastMessage = ref<string | null>(null)

const menuRef = ref<HTMLElement | null>(null)

const route = useRoute()
const tour = useTour()
const drawer = useNavDrawer()

function replayAllTours() {
  closeMenu()
  drawer.hide()
  void tour.resetAll(String(route.name ?? ''))
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function closeMenu() {
  menuOpen.value = false
}

function openChangePassword() {
  closeMenu()
  showChangePassword.value = true
}

function promptLogout() {
  closeMenu()
  showLogoutConfirm.value = true
}

async function handleConfirmLogout() {
  loggingOut.value = true
  try {
    await logoutUser()
  } finally {
    loggingOut.value = false
    showLogoutConfirm.value = false
  }
}

function onPasswordSuccess(message: string) {
  toastMessage.value = message
}

// Click outside handler
function handleClickOutside(event: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(event.target as Node)) {
    closeMenu()
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMenu()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div ref="menuRef" :class="variant === 'popover' ? 'relative inline-block' : 'flex flex-col'">
    <!-- Drawer rows (Figma mobile 1097:77447); the session has no role name, so the package stands in. -->
    <template v-if="variant === 'drawer'">
      <button
        type="button"
        class="flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-primary"
        aria-haspopup="true"
        :aria-expanded="menuOpen"
        aria-label="Menu profil pengguna"
        @click="toggleMenu"
      >
        <UserAvatar :src="src" :name="displayName" shape="round" />
        <span class="min-w-0 flex-1">
          <span class="block truncate text-base font-bold text-ink-strong">{{ displayName }}</span>
          <span class="block truncate text-sm text-ink-muted">{{ packageName }}</span>
        </span>
        <AppIcon name="line-chevron-right" class="size-5 shrink-0" />
      </button>
      <AppModal :open="menuOpen" title="Akun" width="w-[420px]" @close="closeMenu">
        <ProfileMenuPanel
          :package-name="packageName"
          :end-date="formattedEndDate"
          @change-password="openChangePassword"
          @replay-tours="replayAllTours"
          @logout="promptLogout"
          @close="closeMenu"
        />
      </AppModal>
      <slot />
      <button
        type="button"
        class="flex min-h-11 w-full items-center gap-4 rounded-xl px-4 text-left text-base font-medium text-danger-strong hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-primary"
        @click="promptLogout"
      >
        <TintedIcon :src="icons['log-out']" color="bg-danger-strong" class="size-6 shrink-0" />
        Keluar
      </button>
    </template>

    <!-- Trigger: User Avatar Button -->
    <button
      v-if="variant === 'popover'"
      type="button"
      class="block cursor-pointer rounded-2xl outline-none transition focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
      :aria-expanded="menuOpen"
      aria-haspopup="true"
      aria-label="Menu profil pengguna"
      @click.stop="toggleMenu"
    >
      <UserAvatar :src="src" :name="displayName" :shape="shape" />
    </button>

    <!-- Dropdown Popover matching Figma 1097:12648 -->
    <Transition
      v-if="variant === 'popover'"
      enter-from-class="translate-y-2 opacity-0 scale-95"
      enter-active-class="transition duration-150 ease-out"
      leave-to-class="translate-y-2 opacity-0 scale-95"
      leave-active-class="transition duration-100 ease-in"
    >
      <div
        v-if="menuOpen"
        class="absolute top-full z-50 mt-3 w-[360px] sm:w-[382px] rounded-[32px] border border-white bg-surface p-6 shadow-card"
        :class="align === 'right' ? 'right-0' : 'left-0'"
      >
        <ProfileMenuPanel
          :package-name="packageName"
          :end-date="formattedEndDate"
          @change-password="openChangePassword"
          @replay-tours="replayAllTours"
          @logout="promptLogout"
          @close="closeMenu"
        />
      </div>
    </Transition>

    <!-- Stacked Dialog: Ganti Password Modal (Figma 1097:41893 & 1097:42038) -->
    <ChangePasswordModal
      :open="showChangePassword"
      @close="showChangePassword = false"
      @success="onPasswordSuccess"
    />

    <!-- Logout Confirmation Dialog (Legacy promptGlobalLogout.ts) -->
    <ConfirmDialog
      :open="showLogoutConfirm"
      title="Keluar dari Akun"
      :message="`Apakah Anda yakin ingin logout dari akun ${displayName}?`"
      confirm-label="Keluar"
      cancel-label="Batal"
      :busy="loggingOut"
      @confirm="handleConfirmLogout"
      @close="showLogoutConfirm = false"
    />

    <!-- Toast for change password success -->
    <AppToast v-model="toastMessage" variant="success" />
  </div>
</template>
