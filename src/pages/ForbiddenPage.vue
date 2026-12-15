<script setup lang="ts">
// Where read-only accounts land when they open a page that only exists to change data (v1 sends them to /403 too).
import DashboardLayout from '@/layouts/DashboardLayout.vue'
</script>

<template>
  <DashboardLayout title="Akses Terbatas">
    <section class="rounded-2xl border border-white bg-surface p-4 shadow-card md:rounded-[32px] md:p-8">
      <h2 class="text-base font-bold text-ink-strong">Halaman ini tidak tersedia</h2>
      <p class="mt-1 text-sm text-ink-muted">
        Isinya hanya untuk mengubah data, sedangkan akun kamu read-only. Hubungi pemilik akun utama bila perlu akses penuh.
      </p>
      <RouterLink to="/" class="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-primary hover:underline">
        ← Kembali ke Dashboard
      </RouterLink>
    </section>
  </DashboardLayout>
</template>
