(() => {
  const copyright = document.querySelector('.footer-inner > p');
  const project = window.sc_project;
  if (!copyright || !Number.isSafeInteger(project) || document.querySelector('.visitor-count')) return;

  // Only the installation snippet records visits. Re-reading this image cannot
  // add a pageview. Keep the last successful image if the service is offline.
  const source = new URL('https://c.statcounter.com/counter.php');
  source.searchParams.set('displayonly', '1');
  source.searchParams.set('sc_project', project);
  const interval = 2 * 60 * 1000;
  let lastAttempt = 0;
  let pending = null;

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

  function refresh() {
    if (document.hidden || pending || Date.now() - lastAttempt < interval - 1000) return;
    lastAttempt = Date.now();
    const image = new Image();
    pending = image;
    image.alt = 'Cumulative visits recorded by Statcounter';
    image.referrerPolicy = 'no-referrer';
    image.style.display = 'block';
    image.onload = () => {
      if (pending !== image) return;
      pending = null;
      // Do not display a tracking pixel or a broken placeholder as a count.
      if (image.naturalWidth <= 1 || image.naturalHeight <= 1) return;
      display.replaceChildren(image);
      if (!row.isConnected) {
        copyright.replaceWith(row);
        row.append(copyright, counter);
      }
    };
    image.onerror = () => { if (pending === image) pending = null; };
    setTimeout(() => { if (pending === image) pending = null; }, 10000);
    // Avoid reusing an already-decoded image in a long-lived tab.
    source.searchParams.set('rand', Math.floor(lastAttempt / interval));
    image.src = source.href;
  }

  // Let the initial visit reach Statcounter before reading the displayed count.
  setTimeout(() => {
    refresh();
    setInterval(refresh, interval);
  }, 1500);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
})();
