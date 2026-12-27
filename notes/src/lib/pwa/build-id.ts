export const BUILD_STORAGE_KEY = 'simply-notes:build'

/** Inlined at build time — must match public/build-id.txt on the server. */
export const CLIENT_BUILD_ID = process.env.NEXT_PUBLIC_APP_BUILD_ID ?? 'development'