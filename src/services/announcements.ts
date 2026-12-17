import type { Announcement, AnnouncementCategory, AnnouncementPayload, ManagedAnnouncement } from '@/types/announcement'
import { API_BASE } from '@/config/env'
import { apiDelete, apiGet, ApiError, apiSendForm, apiSendJson } from './api'

/** Published announcements for the logged-in user, unread first (GET /announcements). */
export async function fetchAnnouncements(): Promise<{ announcements: Announcement[]; categories: AnnouncementCategory[] }> {
  const body = await apiGet<{ data?: { announcement?: Announcement[]; category?: AnnouncementCategory[] } } | undefined>(
    '/announcements',
  )
  // 204 (none yet) has no body.
  return { announcements: body?.data?.announcement ?? [], categories: body?.data?.category ?? [] }
}

/** Number of unread announcements (GET /announcements/notif). */
export async function fetchUnreadCount(): Promise<number> {
  const body = await apiGet<{ data: number | string | null } | undefined>('/announcements/notif')
  return Number(body?.data ?? 0)
}

/** Opening an announcement by permalink is what marks it as read on the backend. */
export async function markAnnouncementRead(permalink: string): Promise<void> {
  await apiGet(`/announcements/${encodeURIComponent(permalink)}`)
}

// ── Writing them (staff only, see canManageAnnouncement) ──

/** Every announcement, drafts included (GET /announcements/manage). */
export async function fetchManagedAnnouncements(): Promise<ManagedAnnouncement[]> {
  const body = await apiGet<{ data?: unknown } | undefined>('/announcements/manage')
  // A backend without this route takes "manage" for a permalink and doesn't answer with a list.
  if (!Array.isArray(body?.data)) throw new ApiError(404, 'Server belum mendukung pengelolaan pengumuman.')
  return body.data as ManagedAnnouncement[]
}

export async function fetchAnnouncementCategories(): Promise<AnnouncementCategory[]> {
  const body = await apiGet<{ data?: AnnouncementCategory[] } | undefined>('/announcement-categories')
  return body?.data ?? []
}

/** Stores an image for the content and returns its URL. The API serves its own uploads (POST /announcements/images). */
export async function uploadAnnouncementImage(image: Blob): Promise<string> {
  const form = new FormData()
  form.append('file', image, 'gambar')
  const body = await apiSendForm<{ data: { path: string } }>('/announcements/images', 'POST', form)
  return `${API_BASE.replace(/\/+$/, '')}/storage/${body.data.path}`
}

export async function createAnnouncement(payload: AnnouncementPayload): Promise<void> {
  await apiSendJson('/announcements', 'POST', payload)
}

export async function updateAnnouncement(id: number, payload: AnnouncementPayload): Promise<void> {
  await apiSendJson(`/announcements/${id}`, 'PUT', payload)
}

export async function deleteAnnouncement(id: number): Promise<void> {
  await apiDelete(`/announcements/${id}`)
}
