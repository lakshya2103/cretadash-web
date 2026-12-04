/** Registers offline support and offers an update; it never reloads without being asked. */
export function offline(prompt) {
  if (!('serviceWorker' in navigator)) return;
  let asked = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = worker => {
      if (!worker || !navigator.serviceWorker.controller) return;
      prompt.hidden = false;
      prompt.onclick = () => { asked = true; worker.postMessage('update'); };
    };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => { /* private windows and some browsers refuse: the app still works online */ });
}
