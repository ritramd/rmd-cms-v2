<script setup lang="ts">
// Lightbox modal for previewing ad media files (image or video)
import { ref, watch } from 'vue'
import AppModal from '@/components/ui/AppModal.vue'
import type { Advertisement } from '@/types/advertisement'
import { adCreatedOn, isVideoAd } from '@/utils/advertisement'

const props = defineProps<{
  open: boolean
  ad: Advertisement | null
}>()

defineEmits<{
  close: []
}>()

const broken = ref(false)
watch(
  () => [props.open, props.ad?.file],
  () => {
    broken.value = false
  },
)
</script>

<template>
  <AppModal
    :open="open && !!ad"
    :title="ad ? `${ad.advertiser} - ${ad.spot}` : 'Preview Media'"
    width="w-[800px]"
    @close="$emit('close')"
  >
    <div v-if="ad" class="flex flex-col items-center justify-center gap-4">
      <div class="relative flex max-h-[500px] w-full items-center justify-center overflow-hidden rounded-2xl bg-black/90 p-2">
        <p v-if="broken || !ad.file" role="alert" class="px-6 py-16 text-center text-sm text-white">
          File materi tidak bisa dimuat. Coba lagi nanti atau unggah ulang materinya.
        </p>
        <video
          v-else-if="isVideoAd(ad)"
          :src="ad.file"
          controls
          autoplay
          @error="broken = true"
          class="max-h-[480px] max-w-full rounded-xl object-contain"
        />
        <img
          v-else
          :src="ad.file"
          :alt="ad.description"
          @error="broken = true"
          class="max-h-[480px] max-w-full rounded-xl object-contain"
        />
      </div>

      <div class="w-full rounded-xl border border-line bg-canvas p-4 text-xs text-ink">
        <p class="font-bold text-ink">{{ ad.description }}</p>
        <p class="mt-1 text-ink">
          Posisi: <span class="capitalize font-semibold text-ink">{{ ad.spot }}</span> • Dibuat: {{ adCreatedOn(ad) }}
        </p>
      </div>
    </div>
  </AppModal>
</template>
