// The end of an alphabet (or of a revision round). Reaching the last letter used to wrap silently back to the first one.
import { app, page, esc, ic, T, go, activeProfile, chars, lang, langName } from '../core.js';
import { summarize } from '../../../src/progress/store.js';
import { lipi } from '../art/mascot.js';
import { celebrate } from '../fx.js';
import { openLetter } from './lesson.js';
import { today } from '../core.js';

export function vFinish() {
  const f = app.ui.finish; if (!f || !app.LANGS[f.code]) return go('home');
  const p = activeProfile(app.S), cs = chars(f.code), sm = summarize(app.S, p.id, cs, f.code, today());
  const revision = f.kind === 'revision';
  page(`<section class="finish stack" aria-labelledby="fin-h"><div class="finish-art" aria-hidden="true">${lipi('cheer')}</div>
<h1 id="fin-h" tabindex="-1">${T(revision ? 'finish.revision' : 'finish.title', { lang: esc(langName(f.code)) })}</h1>
<p>${T('finish.body', { n: sm.introduced, total: sm.total, m: sm.mastered })}</p>
<div class="row"><button class="btn btn--accent" data-act="finishagain">${ic('refresh')}${T('finish.again')}</button><button class="btn" data-go="play">${ic('play')}${T('finish.play')}</button><button class="btn btn--quiet" data-go="home">${T('finish.home')}</button></div></section>`, { tab: 'home', kind: 'child' });
  celebrate(true);
}
export const actions = { finishagain() { const f = app.ui.finish; app.ui.rq = []; openLetter(chars(f.code)[0], 0); } };
