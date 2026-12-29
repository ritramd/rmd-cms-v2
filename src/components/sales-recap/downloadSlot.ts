import type { InjectionKey, Ref } from 'vue'

/** Spot beside the date filter where the open recap tab puts its download buttons. */
export const RECAP_DOWNLOAD_SLOT: InjectionKey<Readonly<Ref<HTMLElement | null>>> = Symbol('recap-download-slot')
