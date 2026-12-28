(() => {
  const copyright = document.querySelector('.footer-inner > p');
  const tracker = document.querySelector('script[data-goatcounter]');
  if (!copyright || !tracker) return;

  // TOTAL counts visits across the whole site, regardless of the current page.
  async function visits(period) {
    const url = new URL('/counter/TOTAL.json', tracker.dataset.goatcounter);
    if (period) url.searchParams.set('start', period);
    try {
      const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) return null;
      const { count } = await response.json();
      return typeof count === 'number' || (typeof count === 'string' && count.trim())
        ? String(count) : null;
    } catch {
      // An unavailable or blocked counter should leave the normal footer intact.
      return null;
    }
  }

  visits().then(total => {
    if (total === null) return;

    const row = document.createElement('div');
    row.className = 'footer-meta';
    const counter = document.createElement('details');
    counter.className = 'visitor-count';
    counter.innerHTML = `
      <summary>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
        Visitors <strong></strong>
      </summary>
      <div class="visitor-panel">
        <strong>Site visits</strong>
        <dl aria-live="polite">
          <div><dt>All time</dt><dd></dd></div>
        </dl>
        <small>GoatCounter counts visits by session. Updates may take up to four hours.</small>
      </div>`;
    counter.querySelector('summary strong').textContent = total;
    counter.querySelector('dd').textContent = total;
    copyright.replaceWith(row);
    row.append(copyright, counter);

    // Only request the breakdown when a visitor opens the button.
    counter.addEventListener('toggle', async () => {
      const periods = [['week', 'Past week'], ['month', 'Past month']];
      const counts = await Promise.all(periods.map(([period]) => visits(period)));
      const list = counter.querySelector('dl');
      periods.forEach(([, label], i) => {
        if (counts[i] === null) return;
        const item = document.createElement('div');
        const term = document.createElement('dt');
        const value = document.createElement('dd');
        term.textContent = label;
        value.textContent = counts[i];
        item.append(term, value);
        list.append(item);
      });
    }, { once: true });

    document.addEventListener('pointerdown', event => {
      if (!counter.contains(event.target)) counter.open = false;
    });
    counter.addEventListener('focusout', event => {
      if (!counter.contains(event.relatedTarget)) counter.open = false;
    });
    counter.addEventListener('keydown', event => {
      if (event.key === 'Escape') counter.open = false;
    });
  });
})();
