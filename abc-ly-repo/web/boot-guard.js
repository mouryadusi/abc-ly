// Start-up diagnostics. This is a plain script (not a module) so it still runs when a module fails to load, which is exactly when
// an unexplained white screen would otherwise appear. It does three things:
//  1. keeps the current start-up stage (the app reports it through window.__abcly.stage),
//  2. on a failed file, a script error or an unhandled rejection BEFORE the app has finished starting, shows a plain screen that
//     names the stage, the file and the error, so a failure is visible on a phone and readable in Safari's Web Inspector,
//  3. 20 seconds after the page has loaded, if the app has still not finished starting, shows the same screen with the stage
//     it is stuck at. This only reports; it does not pretend the app started.
// It never reads saved data. Messages are cut down to the error name and the text before the first quote mark, with URL queries
// removed (a JSON error can quote part of the stored data); no child names or progress are ever displayed or logged.
(function () {
  'use strict';
  var W = window, stage = 'page', booted = false, shown = false, problems = [];
  function clean(s) {
    // Everything from the first quote mark on is dropped: a JSON error quotes part of the stored data, and its quotes can be nested.
    s = String(s == null ? '' : s); var q = s.search(/["'`]/); if (q >= 0) s = s.slice(0, q) + '…';
    return s.replace(/([?#])[^\s)]*/g, '$1…').replace(/\s+/g, ' ').slice(0, 160);
  }
  function pathOf(u) { try { return new URL(u, location.href).pathname; } catch (e) { return clean(u); } }
  function panel() {
    var id = 'boot-fail', el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div'); el.id = id; el.setAttribute('role', 'alert');
      el.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:auto;padding:24px;background:#FBF7F0;color:#2A2118;font:16px/1.5 -apple-system,system-ui,sans-serif';
      (document.body || document.documentElement).appendChild(el);
    }
    return el;
  }
  function add(tag, text, css) { var n = document.createElement(tag); n.textContent = text; if (css) n.style.cssText = css; return n; }
  function show(kind) {
    if (booted) return; shown = true;
    var el = panel(); while (el.firstChild) el.removeChild(el.firstChild);
    el.appendChild(add('h1', kind === 'slow' ? 'ABC LY is taking too long to start' : 'ABC LY could not start', 'font-size:24px;margin:0 0 8px'));
    el.appendChild(add('p', 'Saved learning data stays on this device; this screen does not read or change it. Please close the app and open it again. If this keeps happening, send these details to support.', 'margin:0 0 16px'));
    var box = add('pre', '', 'white-space:pre-wrap;word-break:break-word;background:#fff;border:1px solid #d9cfc0;border-radius:12px;padding:12px;font:13px/1.45 ui-monospace,Menlo,monospace');
    var lines = ['stage: ' + stage, 'page: ' + location.pathname, 'online: ' + (navigator.onLine ? 'yes' : 'no')];
    for (var i = 0; i < problems.length && i < 6; i++) lines.push((i + 1) + '. ' + problems[i]);
    if (!problems.length) lines.push('no error was reported; the app stopped at the stage above');
    box.textContent = lines.join('\n'); el.appendChild(box);
    var b = add('button', 'Try again', 'margin-top:16px;padding:12px 20px;font:inherit;border:0;border-radius:12px;background:#E8742C;color:#fff;min-height:44px');
    b.onclick = function () { location.reload(); }; el.appendChild(b);
  }
  function problem(text) { if (booted) return; if (problems.indexOf(text) < 0) problems.push(text); show('error'); }
  W.__abcly = {
    stage: function (s) { stage = s; W.__abclyStage = s; },
    booted: function () { booted = true; W.__abclyBooted = true; var el = document.getElementById('boot-fail'); if (el) el.parentNode.removeChild(el); },
    fail: function (e) { problem('stage ' + stage + ': ' + clean((e && e.name) || 'Error') + ': ' + clean(e && e.message)); }
  };
  // Failed <script>, <link> and <img> loads do not bubble, so listen in the capture phase.
  W.addEventListener('error', function (ev) {
    var t = ev.target;
    if (t && t !== W && (t.src || t.href)) return problem('file failed to load: ' + pathOf(t.src || t.href));
    problem('stage ' + stage + ': ' + clean(ev.message) + (ev.filename ? ' (' + pathOf(ev.filename) + ':' + (ev.lineno || 0) + ')' : ''));
  }, true);
  W.addEventListener('unhandledrejection', function (ev) { var r = ev.reason; problem('stage ' + stage + ': unhandled ' + clean((r && r.name) || 'rejection') + ': ' + clean(r && r.message)); });
  W.addEventListener('load', function () { setTimeout(function () { if (!booted && !shown) show('slow'); }, 20000); });
})();
