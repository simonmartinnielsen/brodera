// Registers the service worker in production builds. In development it would
// fight Bun's hot reloading, so any previously installed worker is removed.
export function setupServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (process.env.NODE_ENV === 'production') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('Service worker failed:', err));
    });
  } else {
    void navigator.serviceWorker.getRegistrations().then((regs) => {
      for (const r of regs) void r.unregister();
    });
  }
}
