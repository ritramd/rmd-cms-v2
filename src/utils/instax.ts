// Defaults and form layout of the Custom Instax page (v1 pages/custom-instax/index.vue).
import type { InstaxConfig, InstaxCopyFieldSpec } from '@/types/instax'

/** v1's starting values, used for anything the saved config leaves out. */
export function defaultInstaxConfig(): InstaxConfig {
  return {
    is_active: false,
    max_quantity: 3,
    period_days: 1,
    apply_scope: 'ALL_INSTAX_MACHINES',
    start_at: null,
    end_at: null,
    product_ids: [],
    product_rules: [],
    copy: {
      consentTitle: 'Persetujuan Perlindungan Data Pribadi',
      consentMessage:
        'Untuk verifikasi pembelian, kami akan meminta nomor HP Anda. Data hanya digunakan untuk pembatasan pembelian sesuai ketentuan yang berlaku, disimpan secara aman, dan tidak dibagikan kepada pihak lain. Dengan melanjutkan, Anda menyetujui pemrosesan data tersebut.',
      consentAgreeLabel: 'Setuju & Lanjutkan',
      otpTitle: 'Verifikasi Pembelian',
      otpSubtitle: 'Produk ini memiliki batas pembelian. Masukkan nomor HP Anda untuk menerima kode OTP.',
      otpPhoneLabel: 'Nomor HP (WhatsApp)',
      otpVerifyTitle: 'Masukkan Kode OTP',
      otpVerifySubtitle: 'Kode OTP telah dikirim ke nomor Anda.',
      otpWrongCodeMessage: 'Kode OTP salah atau kedaluwarsa. Coba lagi.',
      limitBlockedTitle: 'Batas Pembelian Tercapai',
      limitBlockedMessage: 'Anda telah mencapai batas maksimal pembelian pada periode saat ini.',
      qrLoadingMessage: 'Mohon tunggu, QR sedang disiapkan.',
      qrErrorMessage: 'Mohon maaf, terjadi kendala saat membuat QRIS. Silakan coba lagi.',
    },
  }
}

/** Saved config over the defaults; rules fall back to the default limit per product, as v1. */
export function normalizeInstaxConfig(saved: Partial<InstaxConfig> | null): InstaxConfig {
  const base = defaultInstaxConfig()
  if (!saved) return base
  const maxQuantity = Number(saved.max_quantity) || base.max_quantity
  const periodDays = Number(saved.period_days) || base.period_days
  const productIds = Array.isArray(saved.product_ids) ? saved.product_ids : []
  return {
    is_active: Boolean(saved.is_active),
    max_quantity: maxQuantity,
    period_days: periodDays,
    apply_scope: saved.apply_scope || base.apply_scope,
    start_at: saved.start_at ?? null,
    end_at: saved.end_at ?? null,
    product_ids: productIds,
    product_rules: Array.isArray(saved.product_rules)
      ? saved.product_rules
      : productIds.map((id) => ({ product_id: id, max_quantity: maxQuantity, period_days: periodDays })),
    copy: { ...base.copy, ...(saved.copy ?? {}) },
  }
}

/** "YYYY-MM-DD HH:mm:ss" ↔ the datetime-local value "YYYY-MM-DDTHH:mm". */
export const toDateTimeInput = (value: string | null) => (value ? value.replace(' ', 'T').slice(0, 16) : '')
export const fromDateTimeInput = (value: string) => (value ? `${value.replace('T', ' ')}:00` : null)

export const INSTAX_COPY_SECTIONS: { title: string; fields: InstaxCopyFieldSpec[] }[] = [
  {
    title: 'Consent Perlindungan Data Pribadi (PDP)',
    fields: [
      { key: 'consentTitle', label: 'Judul Consent', limit: 40 },
      { key: 'consentAgreeLabel', label: 'Label Tombol Setuju', limit: 130 },
      { key: 'consentMessage', label: 'Isi Consent', limit: 350, rows: 4, wide: true },
    ],
  },
  {
    title: 'Copy Flow OTP',
    fields: [
      { key: 'otpTitle', label: 'Judul OTP', limit: 35, required: true },
      { key: 'otpPhoneLabel', label: 'Label Input Nomor HP', limit: 30 },
      { key: 'otpSubtitle', label: 'Subjudul OTP', limit: 100, rows: 2 },
      { key: 'otpVerifyTitle', label: 'Judul Verifikasi OTP', limit: 30 },
      { key: 'otpVerifySubtitle', label: 'Subjudul Verifikasi OTP', limit: 50, rows: 2 },
      { key: 'otpWrongCodeMessage', label: 'Pesan OTP Salah/Kedaluwarsa', limit: 60 },
    ],
  },
  {
    title: 'Copy Limit & QR',
    fields: [
      { key: 'limitBlockedTitle', label: 'Judul Limit Tercapai', limit: 35, required: true },
      { key: 'limitBlockedMessage', label: 'Pesan Limit Tercapai', limit: 240, rows: 2 },
      { key: 'qrLoadingMessage', label: 'Pesan Loading QR', limit: 50, required: true },
      { key: 'qrErrorMessage', label: 'Pesan Error QR', limit: 80, rows: 2 },
    ],
  },
]
