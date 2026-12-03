// Hubungi Kami forms (v1 components/kontak/*; rmd-api-cms interfaces/class/iKritikSaran.ts, iBugReport.ts).

export type ContactCategory = 'kritik-saran' | 'report-bug'

/** POST /kritik-saran; the backend fills user_id from the token. */
export interface FeedbackPayload {
  kritik_saran: string
}

export type BugReportDevice = 'Komputer/PC' | 'Handphone'

/** POST /bug-report; `time` is any date string dayjs can read (stored as YYYY-MM-DD HH:mm:ss). */
export interface BugReportPayload {
  bug: string
  description: string
  time: string
  device: BugReportDevice
}
