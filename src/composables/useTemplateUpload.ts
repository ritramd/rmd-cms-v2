import type { TemplateUpload } from '@/types/planogramTemplate'

let pending: TemplateUpload | null = null

/**
 * An Excel file read on the Draft Planogram list, on its way to the editor of a new template. Taken once: opening
 * the editor again starts empty.
 */
export function useTemplateUpload() {
  return {
    hand(upload: TemplateUpload) {
      pending = upload
    },
    take(): TemplateUpload | null {
      const upload = pending
      pending = null
      return upload
    },
  }
}
