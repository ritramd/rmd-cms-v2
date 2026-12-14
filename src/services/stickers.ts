// Persisted 3D sticker wraps per machine (backend: /machine-stickers/:vmcode).
// Files are stored as relative paths under public/storage (e.g. "stickers/…")
// and resolved to absolute URLs with storageUrl() before previewing.
import type { StickerSide } from '@/types/editor3d'
import { apiDelete, apiGet, apiSendForm } from './api'

export interface MachineSticker {
  id: number
  vm_code: string
  side: StickerSide
  file: string
  original_name: string | null
  created_at?: string
  updated_at?: string | null
}

/** Saved stickers of a machine. 204 (no stickers yet) is an empty list. */
export async function fetchMachineStickers(code: string): Promise<MachineSticker[]> {
  const body = await apiGet<{ data: MachineSticker[] } | undefined>(
    `/machine-stickers/${encodeURIComponent(code)}`,
  )
  return body?.data ?? []
}

/** Uploads (and upserts) one side; the response carries the stored file path. */
export async function uploadMachineSticker(
  code: string,
  side: StickerSide,
  file: File,
): Promise<MachineSticker> {
  const form = new FormData()
  form.set('side', side)
  form.set('file', file, file.name)
  const body = await apiSendForm<{ data: MachineSticker }>(
    `/machine-stickers/${encodeURIComponent(code)}`,
    'POST',
    form,
  )
  return body.data
}

/** Deletes one saved side; a missing row (404) counts as already deleted. */
export async function deleteMachineSticker(code: string, side: StickerSide): Promise<void> {
  await apiDelete(`/machine-stickers/${encodeURIComponent(code)}/${side}`)
}
