// Live status for the Projects heading, from Gatus, re-checked every 60 seconds.
// The heading reads "Projects · online" while the newest result of every check of every listed group
// passed, and "Projects · degraded" once one failed. Without an answer it stays "Projects".
// The status text links to the status page.
(function () {
  var el = document.getElementById('projStatus');
  if (!el) return;
  var BASE = el.getAttribute('data-base') || '';
  var groups = (el.getAttribute('data-groups') || '').split(',');

  var link = document.createElement('a');
  link.href = BASE;

  function set(state, text) {
    el.setAttribute('data-state', state);
    // Unchanged: leave the link alone, so it keeps the focus and is not announced again.
    if (link.textContent === text) return;
    link.textContent = text;
    el.textContent = '';
    if (text) el.append(' · ', link);
  }

  function check() {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 6000);
    fetch(BASE + '/api/v1/endpoints/statuses?pageSize=1', { signal: ctrl.signal, headers: { 'Accept': 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(timer);
        var seen = {}, degraded = false;
        (Array.isArray(data) ? data : []).forEach(function (e) {
          if (groups.indexOf(e.group) < 0) return;
          var res = e.results || [];
          if (!res.length) return;
          seen[e.group] = true;
          // Gatus lists the results oldest first.
          if (!res[res.length - 1].success) degraded = true;
        });
        if (degraded) set('degraded', 'degraded');
        else if (groups.every(function (g) { return seen[g]; })) set('ok', 'online');
        else set('', '');
      })
      .catch(function () { clearTimeout(timer); });
  }

  check();
  setInterval(function () { if (!document.hidden) check(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
