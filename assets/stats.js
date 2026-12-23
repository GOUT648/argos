(() => {
  'use strict';
  const cards = [...document.querySelectorAll('[data-network]')];
  if (!cards.length || location.protocol === 'file:') return;
  const ro = document.documentElement.lang === 'ro';
  const locale = ro ? 'ro-RO' : 'en-GB';
  const format = new Intl.NumberFormat(locale);
  const count = n => format.format(n);
  const dateFormat = new Intl.DateTimeFormat(locale, {
    timeZone: 'Europe/Chisinau', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  const valid = n => Number.isSafeInteger(n) && n >= 0;
  function roCount(n, singular, plural) {
    return count(n) + (n === 1 ? ' ' + singular : ((n >= 20 && (n % 100 === 0 || n % 100 >= 20)) ? ' de ' : ' ') + plural);
  }
  function enCount(n, singular, plural) {
    return count(n) + ' ' + (n === 1 ? singular : plural);
  }
  const stamp = (t, stale) => (ro ? (stale ? 'Arhivă · ' : 'Actualizat · ') : (stale ? 'Snapshot · ' : 'Updated · ')) + dateFormat.format(t);
  function paint(card, data) {
    const date = Date.parse(data?.asOf);
    const time = card.querySelector('time');
    if (!Number.isFinite(date) || date < Date.parse(time.dateTime) || date > Date.now()+300000) return;
    if (!valid(data.views)) return;
    const panel = document.getElementById(card.getAttribute('aria-controls'));
    let detail, title, description;
    if (card.dataset.network === 'instagram') {
      const {days, followers, reach, interactions, visits, media} = data;
      if (days !== 30 || ![followers, reach, interactions, visits, media].every(valid)) return;
      detail = ro ? '30 de zile · ' + roCount(followers,'urmăritor','urmăritori') : '30 days · ' + enCount(followers,'follower','followers');
      title = ro
        ? roCount(reach,'cont','conturi') + (reach === 1 ? ' a văzut' : ' au văzut') + ' postările noastre în 30 de zile.'
        : enCount(reach,'account','accounts') + ' reached in 30 days.';
      description = ro
        ? 'Instagram a înregistrat ' + roCount(interactions,'interacțiune','interacțiuni') + ' și ' + roCount(visits,'vizită','vizite') + ' pe profil în această perioadă. La data actualizării, contul avea ' + roCount(followers,'urmăritor','urmăritori') + ' și ' + roCount(media,'postare','postări') + '.'
        : 'Instagram recorded ' + enCount(interactions,'interaction','interactions') + ' and ' + enCount(visits,'profile visit','profile visits') + ' in that period. At the last update, our account had ' + enCount(followers,'follower','followers') + ' and ' + enCount(media,'post','posts') + '.';
    } else {
      const n = data.count;
      if (!valid(n) || n < 1 || n > 15) return;
      const videos = ro ? (n === 1 ? 'ultimul clip' : 'ultimele ' + count(n) + ' clipuri') : (n === 1 ? 'latest video' : 'latest ' + count(n) + ' videos');
      detail = 'TAIStudio · ' + videos;
      const mean = Math.round(data.views/n);
      title = ro ? 'În medie, ' + roCount(mean,'vizualizare','vizualizări') + ' pe clip.' : enCount(mean,'view','views') + ' per video on average.';
      description = ro
        ? 'Adunăm vizualizările publice de la lansare pentru ' + videos + ' de pe TAIStudio. La fiecare publicare nouă, lista se schimbă.'
        : n === 1 ? 'The public count covers our latest video on TAIStudio since release.'
        : 'We add up the public views each of the ' + videos + ' on TAIStudio has received since release. The selection changes with each upload.';
    }
    card.querySelector('[data-total]').textContent = count(data.views);
    card.querySelector('[data-period]').textContent = detail;
    time.dateTime = new Date(date).toISOString();
    panel.querySelector('h2').textContent = title;
    panel.querySelector('p').textContent = description;
  }
  function dates(){
    for (const card of cards) {
      const time = card.querySelector('time');
      const date = Date.parse(time.dateTime);
      if (Number.isFinite(date)) time.textContent = stamp(date,Date.now()-date > 36*3600000);
    }
  }
  let lastAttempt = 0;
  async function refresh() {
    if (document.hidden || Date.now()-lastAttempt < 15*60000) return;
    lastAttempt = Date.now();
    dates();
    const controller = new AbortController();
    const cancel = setTimeout(() => controller.abort(),8000);
    try {
      // Only pre-approved summary fields. Visitors never contact Meta or YouTube.
      const response = await fetch('https://raw.githubusercontent.com/GOUT648/argos/stats/metrics.json', {
        credentials:'omit', referrerPolicy:'no-referrer', cache:'no-cache',
        redirect:'error', signal:controller.signal
      });
      if (!response.ok) return;
      const text = await response.text();
      if (text.length>4096) return;
      const body = JSON.parse(text);
      if (body?.version !== 1) return;
      for (const card of cards) paint(card, body[card.dataset.network]);
      dates();
    } catch {
      // The dated, server-rendered snapshot stays visible when offline.
    } finally { clearTimeout(cancel); }
  }
  refresh();
  document.addEventListener('visibilitychange',refresh);
  setInterval(refresh, 15*60000);
})();
