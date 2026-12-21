// Live status for the Projects heading, from Gatus, re-checked every 60 seconds.
// The heading reads "Projects · all online" while the newest result of every check of every listed group
// passed, and names the projects that are down otherwise. Without an answer it stays "Projects".
(function () {
  var el = document.getElementById('projStatus');
  if (!el) return;
  var BASE = el.getAttribute('data-base') || '';
  var groups = {};
  (el.getAttribute('data-groups') || '').split(',').forEach(function (pair) {
    var i = pair.indexOf('=');
    if (i > 0) groups[pair.slice(0, i)] = pair.slice(i + 1);
  });

  function set(state, text) {
    el.setAttribute('data-state', state);
    el.textContent = text;
  }

  function check() {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 6000);
    fetch(BASE + '/api/v1/endpoints/statuses?pageSize=1', { signal: ctrl.signal, headers: { 'Accept': 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
      .then(function (data) {
        clearTimeout(timer);
        var seen = {}, down = {};
        (Array.isArray(data) ? data : []).forEach(function (e) {
          if (!(e.group in groups)) return;
          var res = e.results || [];
          if (!res.length) return;
          seen[e.group] = true;
          // Gatus lists the results oldest first.
          if (!res[res.length - 1].success) down[e.group] = true;
        });
        var names = Object.keys(groups).filter(function (g) { return down[g]; }).map(function (g) { return groups[g]; });
        if (names.length) set('down', ' · ' + names.join(', ') + ' down');
        else if (Object.keys(groups).every(function (g) { return seen[g]; })) set('ok', ' · all online');
        else set('', '');
      })
      .catch(function () { clearTimeout(timer); });
  }

  check();
  setInterval(function () { if (!document.hidden) check(); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
