// Operasional › Technical Support report (v1 pages/technical-support; rmd-api-cms tsReport.controller.ts).

/** GET /ts-categories: a problem category and its sub-categories. */
export interface TsCategory {
  name: string
  sub: string[]
}

export type TsStatus = 'Selesai' | 'Pending'
export type TsTimeZone = 'WIB' | 'WITA' | 'WIT'

/** POST /ts-report; every field is required by the backend. */
export interface TsReportPayload {
  kode_mesin: string
  category: string
  sub_category: string
  /** The reporting technician's email (v1: the logged-in user). */
  teknisi: string
  problem: string
  troubleshoot: string
  status: TsStatus
  /** "YYYY-MM-DD HH:mm" */
  time: string
  zona_waktu: TsTimeZone
}
