<script setup lang="ts">
// Edit a user's package, sub roles, parent, subscription end and category (v1 pages/user-package-management
// dialog). As v1: package and end date only for parents / main clients, category only for main clients.
import { computed, ref, watch } from 'vue'
import { fieldClass, fieldLabelClass, fieldStateClass } from '@/components/products/formStyles'
import AppButton from '@/components/ui/AppButton.vue'
import AppCheckbox from '@/components/ui/AppCheckbox.vue'
import AppModal from '@/components/ui/AppModal.vue'
import AppSelect from '@/components/ui/AppSelect.vue'
import type { PackageUser } from '@/types/admin'
import type { UpdateUserPackagePayload } from '@/types/user'
import { PACKAGE_ROLE_IDS, SUB_ROLE_OPTIONS, formatSubRoles, parseSubRoles, type PackageName } from '@/utils/userPackage'

const props = defineProps<{
  user: PackageUser | null
  /** Users that can be a parent (have sub accounts or are main clients). */
  parents: PackageUser[]
  /** The user has sub accounts. */
  isParent: boolean
  submitting?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: UpdateUserPackagePayload]
}>()

const pkg = ref<PackageName | ''>('')
const roles = ref<string[]>([])
/** 0: the account has no parent on record. It's then left out of the save, not turned into account 1's. */
const parentId = ref(0)
const endDate = ref('')
const category = ref('perorangan')
const roleSearch = ref('')

watch(
  () => props.user,
  (u) => {
    if (!u) return
    pkg.value = u.package in PACKAGE_ROLE_IDS ? (u.package as PackageName) : ''
    roles.value = parseSubRoles(u.sub_role)
    parentId.value = u.parent_id ?? 0
    endDate.value = u.subscription_end_date?.slice(0, 10) ?? ''
    category.value = u.category || 'perorangan'
    roleSearch.value = ''
  },
  { immediate: true },
)

const isMainClient = computed(() => parseSubRoles(props.user?.sub_role).includes('main-client'))
const canEditPackage = computed(() => props.isParent || isMainClient.value)
const visibleRoles = computed(() => {
  const q = roleSearch.value.trim().toLowerCase()
  return q
    ? SUB_ROLE_OPTIONS.filter((r) => [r.value, r.label, r.description].some((t) => t.toLowerCase().includes(q)))
    : SUB_ROLE_OPTIONS
})

function setRole(value: string, on: boolean) {
  roles.value = on ? [...new Set([...roles.value, value])] : roles.value.filter((r) => r !== value)
}

function submit() {
  const payload: UpdateUserPackagePayload = {
    sub_role: formatSubRoles(roles.value),
    ...(parentId.value ? { parent_id: parentId.value } : {}),
  }
  if (canEditPackage.value) {
    if (pkg.value) payload.role_id = PACKAGE_ROLE_IDS[pkg.value]
    payload.subscription_end_date = endDate.value || null
  }
  if (isMainClient.value) payload.category = category.value
  emit('submit', payload)
}

const input = [fieldClass, fieldStateClass(false), 'h-10 text-sm']
</script>

<template>
  <AppModal :open="user !== null" :title="`Ubah ${user?.name ?? ''}`" :busy="submitting" width="w-[640px]" @close="emit('close')">
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <p class="text-sm text-ink">{{ user?.email }}</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Parent</span>
          <AppSelect v-model="parentId" :class="input">
            <option v-if="!user?.parent_id" :value="0">Belum diatur</option>
            <option :value="1">Tanpa parent (main)</option>
            <option v-for="p in parents.filter((x) => x.id !== user?.id)" :key="p.id" :value="p.id">
              {{ p.name }} ({{ p.email }})
            </option>
          </AppSelect>
        </label>
        <label v-if="canEditPackage" class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Paket</span>
          <AppSelect v-model="pkg" :class="input">
            <option value="" disabled>Pilih paket</option>
            <option v-for="(_, name) in PACKAGE_ROLE_IDS" :key="name" :value="name">{{ name }}</option>
          </AppSelect>
        </label>
        <label v-if="canEditPackage" class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Subscription Berakhir</span>
          <input v-model="endDate" type="date" :class="input" />
        </label>
        <label v-if="isMainClient" class="flex flex-col gap-1">
          <span :class="fieldLabelClass">Kategori</span>
          <AppSelect v-model="category" :class="input">
            <option value="perorangan">Perorangan</option>
            <option value="perusahaan">Perusahaan</option>
          </AppSelect>
        </label>
      </div>

      <fieldset class="flex flex-col gap-2">
        <legend :class="fieldLabelClass">Sub Role</legend>
        <input v-model="roleSearch" type="search" placeholder="Cari sub role…" :class="[...input, 'mt-2']" />
        <ul class="max-h-60 divide-y divide-line overflow-y-auto rounded-xl border border-line">
          <li v-for="r in visibleRoles" :key="r.value">
            <label class="flex cursor-pointer items-start gap-3 px-4 py-2.5">
              <AppCheckbox
                :model-value="roles.includes(r.value)"
                :label="r.label"
                class="mt-0.5"
                @update:model-value="setRole(r.value, $event)"
              />
              <span class="flex flex-col">
                <span class="text-sm font-semibold text-ink-black">{{ r.label }} <span class="font-mono text-xs text-ink">{{ r.value }}</span></span>
                <span class="text-xs text-ink">{{ r.description }}</span>
              </span>
            </label>
          </li>
        </ul>
      </fieldset>

      <p v-if="error" role="alert" class="text-sm text-offline-text">{{ error }}</p>

      <div class="flex justify-end gap-3">
        <AppButton :disabled="submitting" @click="emit('close')">Batalkan</AppButton>
        <AppButton type="submit" variant="primary" :disabled="submitting">
          {{ submitting ? 'Menyimpan…' : 'Simpan' }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
