<script setup lang="ts">
// Hubungi Kami (v1 pages/kontak/index.vue): pick Kritik & Saran or Report Bug, then fill that form.
// Not in Figma; card and tabs follow the Billing page (BillingTabs).
import { ref } from 'vue'
import BugReportForm from '@/components/contact/BugReportForm.vue'
import FeedbackForm from '@/components/contact/FeedbackForm.vue'
import AppToast from '@/components/ui/AppToast.vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import type { ContactCategory } from '@/types/contact'

const CATEGORIES: { id: ContactCategory; label: string }[] = [
  { id: 'kritik-saran', label: 'Kritik & Saran' },
  { id: 'report-bug', label: 'Report Bug' },
]

const category = ref<ContactCategory>('kritik-saran')
const success = ref<string | null>(null)
const failure = ref<string | null>(null)
</script>

<template>
  <DashboardLayout
    title="Hubungi Kami"
    subtitle="Punya kritik dan saran, atau menemukan masalah di sistem kami? Tulis di sini."
  >
    <div class="flex max-w-3xl flex-col gap-6">
      <div data-tour="contact-category" role="tablist" aria-label="Kategori" class="flex w-full max-w-md gap-2 rounded-xl bg-surface p-2 shadow-card">
        <button
          v-for="c in CATEGORIES"
          :key="c.id"
          type="button"
          role="tab"
          :aria-selected="category === c.id"
          class="flex-1 rounded-xl px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover"
          :class="
            category === c.id
              ? 'bg-action py-[11px] font-bold text-white shadow-primary'
              : 'py-2.5 font-medium text-ink hover:bg-surface-muted'
          "
          @click="category = c.id"
        >
          {{ c.label }}
        </button>
      </div>

      <section data-tour="page-content" class="rounded-2xl bg-surface p-4 md:p-8 shadow-card">
        <FeedbackForm v-if="category === 'kritik-saran'" @sent="success = $event" @failed="failure = $event" />
        <BugReportForm v-else @sent="success = $event" @failed="failure = $event" />
      </section>
    </div>

    <AppToast v-model="success" variant="success" />
    <AppToast v-model="failure" variant="error" />
  </DashboardLayout>
</template>
