(() => {
  const copyright = document.querySelector('.footer-inner > p');
  const tracker = document.querySelector('script[data-goatcounter]');
  if (!copyright || !tracker || document.querySelector('.visitor-count')) return;

  const source = 'https://api.github.com/repos/Trace-sdu/trace-sdu.github.io/contents/total.json?ref=visitor-data';
  const mirror = 'https://raw.githubusercontent.com/Trace-sdu/trace-sdu.github.io/visitor-data/total.json';
  const fallback = new URL('/counter/TOTAL.json', tracker.dataset.goatcounter);
  fallback.searchParams.set('start', '2026-01-01');
  const interval = 2 * 60 * 1000;
  let displayedTotal = 0;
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
      if (typeof count === 'number') return Number.isSafeInteger(count) && count > 0 ? count : null;
      if (typeof count !== 'string') return null;
      const raw = count.trim();
      if (!/^(?:\d+|\d{1,3}(?:[,\s.]\d{3})+)$/.test(raw)) return null;
      const number = Number(raw.replace(/[,\s.]/g, ''));
      return Number.isSafeInteger(number) && number > 0 ? number : null;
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

  // Ignore failures, unexpected zeros and older responses on the same page.
  function showTotal(total) {
    if (total === null || total <= displayedTotal) return;
    displayedTotal = total;
    display.textContent = format.format(total);
    if (!row.isConnected) {
      copyright.replaceWith(row);
      row.append(copyright, counter);
    }
  }

  async function refresh() {
    if (document.hidden || inFlight || Date.now() - lastAttempt < interval - 1000) return;
    lastAttempt = Date.now();
    inFlight = true;
    try {
      // The synchronized total is authoritative. The public GoatCounter widget
      // may be cached for hours, so use it only if both GitHub URLs fail.
      let count = await readTotal(source, { Accept: 'application/vnd.github.raw+json' });
      if (count === null) count = await readTotal(mirror);
      if (count === null && !displayedTotal) count = await readTotal(fallback);
      showTotal(count);
    } finally {
      inFlight = false;
    }
  }

  refresh();
  setInterval(refresh, interval);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
})();
