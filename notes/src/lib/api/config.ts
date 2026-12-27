/** When set, the app uses phone login and persists to the Spring Boot API. */
export function notesApiBaseUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_NOTES_API_URL?.trim()
  if (!raw) return null
  return raw.replace(/\/$/, '')
}

export function isCloudSyncEnabled(): boolean {
  return notesApiBaseUrl() != null
}