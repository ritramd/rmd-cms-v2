import { API_BASE, STORAGE_BASE } from '@/config/env'

const PRIMARY = STORAGE_BASE.replace(/\/?$/, '/')
const FALLBACK = `${API_BASE.replace(/\/+$/, '')}/storage/`

/** The same file on the API's own host; null when the address isn't in storage or is already the API's. */
export function storageFallbackUrl(url: string): string | null {
  if (PRIMARY === FALLBACK || !url.startsWith(PRIMARY)) return null
  return FALLBACK + url.slice(PRIMARY.length)
}

/**
 * Uploads are saved by the API, and older files are served by the CMS host. Where the two don't share a
 * disk (staging) a new upload exists only on the API's host, so a photo or video that fails on the first
 * is tried once on the second. Runs before the components' own error handlers, which see only the last failure.
 */
export function installStorageFallback() {
  window.addEventListener(
    'error',
    (event) => {
      const el = event.target
      if (!(el instanceof HTMLImageElement || el instanceof HTMLVideoElement)) return
      const url = storageFallbackUrl(el.src)
      if (!url) return
      event.stopImmediatePropagation()
      el.src = url
    },
    true,
  )
}
