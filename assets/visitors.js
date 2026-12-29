(() => {
  const copyright = document.querySelector('.footer-inner > p');
  const tracker = document.querySelector('script[data-goatcounter]');
  if (!copyright || !tracker) return;

  const source = 'https://api.github.com/repos/Trace-sdu/trace-sdu.github.io/contents/total.json?ref=visitor-data';
  const fallback = new URL('/counter/TOTAL.json', tracker.dataset.goatcounter);
  fallback.searchParams.set('start', '2026-01-01');
  const interval = 5 * 60 * 1000;
  let lastAttempt = 0;
  let inFlight = false;

  async function readTotal(url, headers = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const result = await fetch(url, {
        headers, cache: 'no-cache', credentials: 'omit',
        referrerPolicy: 'no-referrer', signal: controller.signal
      });
      if (!result.ok) return null;
      const { count } = await result.json();
      // The public endpoint formats thousands with thin spaces or commas.
      const raw = String(count).trim();
      if (!/^(?:\d+|\d{1,3}(?:[,\s.]\d{3})+)$/.test(raw)) return null;
      const number = Number(raw.replace(/[,\s.]/g, ''));
      return Number.isSafeInteger(number) ? number : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  const row = document.createElement('div');
  row.className = 'footer-meta';
  const counter = document.createElement('span');
  counter.className = 'visitor-count';
  counter.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
      <circle cx="12" cy="12" r="3"/>
    </svg>
    Total Visitors <strong></strong>`;
  const display = counter.querySelector('strong');
  const format = new Intl.NumberFormat('en-US');

  async function refresh() {
    if (document.hidden || inFlight || Date.now() - lastAttempt < interval - 1000) return;
    lastAttempt = Date.now();
    inFlight = true;
    try {
      let total = await readTotal(source, { Accept: 'application/vnd.github.raw+json' });
      // If the API is down, keep any value already displayed on this page.
      if (total === null && !display.textContent) total = await readTotal(fallback);
      if (total === null) return;
      display.textContent = format.format(total);
      if (!row.isConnected) {
        copyright.replaceWith(row);
        row.append(copyright, counter);
      }
    } finally {
      inFlight = false;
    }
  }

  refresh();
  setInterval(refresh, interval);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
})();
