// Member card helpers (v1 pages/membership).

/**
 * The backend "deactivates" a card by prefixing its number with an ISO timestamp
 * (membership.model.ts softDeleteSingleMember) and keeps listing it. Split the two so the table can show the
 * original number and mark the card inactive.
 */
export function memberCard(nomorNfc: string | null): { number: string; deactivatedAt: string | null } {
  const match = nomorNfc?.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)(.*)$/)
  return match ? { number: match[2] || '-', deactivatedAt: match[1] } : { number: nomorNfc ?? '-', deactivatedAt: null }
}
