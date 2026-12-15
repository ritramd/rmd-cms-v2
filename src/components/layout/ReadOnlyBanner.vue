<script setup lang="ts">
// Told on every page, so missing buttons aren't a surprise (v1 components/layout/read-only-banner).
import AppIcon from '@/components/ui/AppIcon.vue'
</script>

<template>
  <p role="status" class="flex shrink-0 items-center gap-2 border-b border-warning/20 bg-warning-soft px-4 py-2.5 text-sm text-warning-strong md:px-8">
    <AppIcon name="eye" class="size-4 shrink-0" />
    <span><strong>Akun ini read-only:</strong> Anda bisa melihat data, tapi tidak bisa mengubahnya.</span>
  </p>
</template>
