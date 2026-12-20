// Noxwarden page count: one anonymous request to GoatCounter. No cookies, nothing stored on your device.
// Sent: page path, page title, the referring site (domain only) and screen size. GoatCounter derives the country and region
// from the IP address and does not store the address. Not sent with Global Privacy Control or Do Not Track,
// from automated browsers, or from copies of the site served anywhere but noxwarden.com.
(() => {
  const n = navigator;
  const skip = location.hostname !== 'noxwarden.com' ? 'off-site'
    : n.globalPrivacyControl || n.doNotTrack === '1' || window.doNotTrack === '1' ? 'signal'
    : n.webdriver ? 'automated' : '';
  window.noxCount = skip || 'counted';
  if (skip) return;
  let r = '';
  try { const u = new URL(document.referrer); if (u.origin !== location.origin) r = u.origin; } catch (e) {}
  const q = new URLSearchParams({ p: location.pathname, t: document.title, r,
    s: [screen.width, screen.height, window.devicePixelRatio || 1].join(','), rnd: Math.random().toString(36).slice(2) });
  const url = 'https://noxwarden.goatcounter.com/count?' + q;
  if (!(n.sendBeacon && n.sendBeacon(url))) fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, credentials: 'omit' }).catch(() => {});
})();
