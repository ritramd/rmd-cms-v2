<script setup lang="ts">
// Membership › Membership Redeem (v1 pages/membership-redeem): look up the purchases of a member card by its
// unique identifier. Not in Figma.
import { ref, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { fieldLabelClass } from '@/components/products/formStyles'
import MemberRedeemTable from '@/components/membership/MemberRedeemTable.vue'
import AppButton from '@/components/ui/AppButton.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import { ApiError } from '@/services/api'
import { fetchMemberRedeems } from '@/services/membership'
import type { MemberRedeem } from '@/types/membership'

const route = useRoute()
const router = useRouter()

const identifier = ref(typeof route.query.id === 'string' ? route.query.id : '')
const searched = ref('')
const rows = shallowRef<MemberRedeem[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

async function search() {
  const id = identifier.value.trim()
  if (!id) return
  searched.value = id
  void router.replace({ query: { id } })
  loading.value = true
  error.value = null
  try {
    rows.value = await fetchMemberRedeems(id)
  } catch (err) {
    error.value = err instanceof ApiError ? err.message : 'Gagal mencari transaksi.'
  } finally {
    loading.value = false
  }
}

if (identifier.value) void search()
</script>

<template>
  <DashboardLayout title="Membership Redeem" subtitle="Lihat transaksi yang dibayar dengan kartu member.">
    <div class="flex flex-col gap-6">
      <form data-tour="page-filters" class="flex max-w-xl flex-wrap items-end gap-3 rounded-2xl bg-surface p-6 shadow-card" @submit.prevent="search">
        <label class="flex min-w-60 flex-1 flex-col gap-2">
          <span :class="fieldLabelClass">Unique Identifier</span>
          <input
            v-model="identifier"
            type="text"
            placeholder="1234ABC"
            class="h-10 w-full rounded-lg border border-control-border bg-surface-muted px-[13px] font-inter text-sm text-ink outline-none placeholder:text-control-border focus:border-action-hover focus:ring-2 focus:ring-action-hover/20"
          />
        </label>
        <AppButton variant="primary" type="submit" icon="search" :disabled="!identifier.trim() || loading">Cari</AppButton>
      </form>

      <MemberRedeemTable
        data-tour="page-content"
        v-if="searched"
        :rows="rows"
        :loading="loading"
        :error="error"
        :empty-text="`Belum ada transaksi untuk ${searched}.`"
      />
    </div>
  </DashboardLayout>
</template>
