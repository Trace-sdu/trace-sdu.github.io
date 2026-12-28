(async () => {
  const copyright = document.querySelector('.footer-inner > p');
  const tracker = document.querySelector('script[data-goatcounter]');
  if (!copyright || !tracker) return;

  async function readTotal(query) {
    const url = new URL('/counter/TOTAL.json', tracker.dataset.goatcounter);
    url.search = query;
    try {
      const response = await fetch(url, {
        cache: 'no-cache',
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
      });
      if (!response.ok) return null;
      const { count } = await response.json();
      if (typeof count !== 'string' && typeof count !== 'number') return null;
      return String(count).trim() || null;
    } catch {
      return null;
    }
  }

  // Include the entire history through today. GoatCounter treats end as midnight UTC.
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  let total = await readTotal('end=' + tomorrow);
  if (total === '0') {
    // Check a cached zero against a second all-time range starting before TRACE launched.
    total = await readTotal('start=2026-01-01');
  }
  if (total === null) return;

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
  counter.querySelector('strong').textContent = total;
  copyright.replaceWith(row);
  row.append(copyright, counter);
})();
