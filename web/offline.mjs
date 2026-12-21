// npm start serves unversioned source files for live editing.
if (new URL(import.meta.url).searchParams.has('v')) {
  const status = document.getElementById('offline-status');
  status.hidden = false;
  status.textContent = 'Saving the app for offline use…';
  try {
    const registration = await navigator.serviceWorker.register('sw.js');
    const worker = registration.active || registration.installing || registration.waiting;
    function showStatus() {
      if (worker.state === 'activated') status.textContent = 'Ready to use offline';
      if (worker.state === 'redundant') status.textContent = 'Offline setup failed. Reload when connected.';
    }
    worker.addEventListener('statechange', showStatus);
    showStatus();
  } catch {
    status.textContent = 'Offline startup is unavailable in this browser.';
  }
}
