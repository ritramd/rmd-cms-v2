<script setup lang="ts">
// Floating help button: replays the tour of the open page (or the menu tour). Not in Figma.
// Phones have it in the navigation drawer instead, where it can't cover the page.
import { useRoute } from 'vue-router'
import { useTour } from '@/composables/useTour'

const route = useRoute()
const tour = useTour()
</script>

<template>
  <!-- Stays rendered during a tour (the overlay covers it): the menu tour's last step points at it. -->
  <button
    type="button"
    data-tour="tour-help"
    class="max-lg:hidden fixed right-6 bottom-6 z-40 flex size-11 items-center justify-center rounded-full bg-action text-lg font-bold text-white shadow-primary transition-colors hover:bg-action-hover active:bg-action-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-hover cursor-pointer"
    title="Panduan halaman ini"
    aria-label="Panduan halaman ini"
    @click="tour.replay(String(route.name ?? ''))"
  >
    ?
  </button>
</template>
