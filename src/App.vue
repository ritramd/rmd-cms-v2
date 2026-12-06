<script setup lang="ts">
import TourOverlay from '@/components/tour/TourOverlay.vue'
</script>

<template>
  <!-- Keyed by route name so routes sharing a page component (Vending Sales / Sales Digital) start fresh. -->
  <RouterView v-slot="{ Component, route }">
    <component :is="Component" :key="route.name" />
  </RouterView>
  <!-- Product tour: here rather than in a layout so walkthroughs that change page keep running. -->
  <TourOverlay />
</template>
