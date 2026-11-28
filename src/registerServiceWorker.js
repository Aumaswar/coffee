function cacheWarmUrls() {
  const urls = performance
    .getEntriesByType('resource')
    .map((entry) => entry.name)
    .filter((name) => name.startsWith('http'));
  urls.push(`${window.location.origin}/`);
  navigator.serviceWorker.controller?.postMessage({ type: 'cache-urls', urls });
}

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => {
        if (navigator.serviceWorker.controller) cacheWarmUrls();
        navigator.serviceWorker.addEventListener('controllerchange', cacheWarmUrls);
      })
      .catch(() => {});
  });
}
