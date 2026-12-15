<script setup lang="ts">
// Figma: div.w-11 / User Avatar (1097:42292, square) and div.w-10 (1097:22038, round)
// Accounts have no photo, so without `src` the frame shows the user's initials.
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    src?: string
    name: string
    shape?: 'square' | 'round'
  }>(),
  { shape: 'square' },
)

const initials = computed(
  () =>
    props.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? '')
      .join('') || '?',
)
</script>

<template>
  <span
    class="block shrink-0 bg-linear-45 from-selected-accent to-info-accent p-0.5"
    :class="shape === 'round' ? 'size-10 rounded-full shadow-hairline' : 'size-11 rounded-2xl shadow-card'"
    :title="name"
  >
    <img
      v-if="src"
      :src="src"
      :alt="name"
      class="size-full border-2 border-white object-cover"
      :class="shape === 'round' ? 'rounded-full' : 'rounded-2xl'"
    />
    <span
      v-else
      class="flex size-full items-center justify-center border-2 border-white bg-selected-bg text-sm font-bold text-selected-text"
      :class="shape === 'round' ? 'rounded-full' : 'rounded-2xl'"
      role="img"
      :aria-label="name"
    >
      {{ initials }}
    </span>
  </span>
</template>
