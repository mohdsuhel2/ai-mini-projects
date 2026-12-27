const PENDING_KEY = 'simply-notes:pending-cloud-sync'

export function markPendingCloudSync(): void {
  try {
    localStorage.setItem(PENDING_KEY, '1')
  } catch {
    /* quota / private mode */
  }
}

export function clearPendingCloudSync(): void {
  try {
    localStorage.removeItem(PENDING_KEY)
  } catch {
    /* ignore */
  }
}

export function hasPendingCloudSync(): boolean {
  try {
    return localStorage.getItem(PENDING_KEY) === '1'
  } catch {
    return false
  }
}