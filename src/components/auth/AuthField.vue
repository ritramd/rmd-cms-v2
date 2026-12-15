<script setup lang="ts">
// Figma: login form field (1097:13179 / 1097:13198)
import { computed, ref, useId } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useBreakpoint } from '@/composables/useBreakpoint'

const props = defineProps<{
  label: string
  type?: 'text' | 'email' | 'password'
  placeholder?: string
  autocomplete?: string
  invalid?: boolean
}>()

const value = defineModel<string>({ required: true })
const id = useId()

// Figma mobile (1097:56676): passwords can be shown. The desktop design has no such button.
const { isMobile } = useBreakpoint()
const revealed = ref(false)
const canReveal = computed(() => isMobile.value && props.type === 'password')
const inputType = computed(() => (canReveal.value && revealed.value ? 'text' : (props.type ?? 'text')))
</script>

<template>
  <div class="flex w-full flex-col gap-1">
    <label :for="id" class="font-inter text-sm font-bold text-ink uppercase">{{ label }}</label>
    <div class="relative">
      <input
        :id="id"
        v-model="value"
        :type="inputType"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :aria-invalid="invalid || undefined"
        class="w-full rounded-lg border bg-surface-muted px-[13px] py-2 font-inter text-sm font-semibold text-ink-black outline-none placeholder:text-control-border focus:ring-2 max-md:h-12"
        :class="[
          invalid ? 'border-critical-accent focus:ring-critical-accent/20' : 'border-control-border focus:border-action-hover focus:ring-action-hover/20',
          canReveal && 'pr-12',
        ]"
      />
      <button
        v-if="canReveal"
        type="button"
        :aria-label="revealed ? 'Sembunyikan password' : 'Tampilkan password'"
        class="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-action-hover"
        @click="revealed = !revealed"
      >
        <AppIcon :name="revealed ? 'eye-off' : 'eye'" class="size-5" />
      </button>
    </div>
  </div>
</template>
