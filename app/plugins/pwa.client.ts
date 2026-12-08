// The service worker exists only to make the app installable; it caches nothing.
export default defineNuxtPlugin(() => {
  if (import.meta.dev || !('serviceWorker' in navigator)) {
    return
  }
  navigator.serviceWorker.register('/sw.js').catch(() => {})
})
