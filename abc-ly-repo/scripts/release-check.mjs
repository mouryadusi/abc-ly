// Says what still stands between this repository and a store release. It reads the real content files, so the
// numbers cannot drift from the truth. Items it cannot check are listed as needing a person.
//   npm run release:check     exit code 1 while anything is open
import fs from 'node:fs'; import path from 'node:path';
import { ROOT } from './precache.mjs';
import { isApproved, frameMatches } from '../src/engine/strokes.js';
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const open = [], done = [];
const check = (ok, text) => (ok ? done : open).push(text);
const review = read('src/i18n/review.json');
for (const code of ['en', 'te', 'hi', 'ar']) {
  const lang = read(`content/${code}.json`), letters = lang.groups.flatMap(g => g.characters);
  const strokes = read(`content/strokes/${code}.json`).strokeSets.filter(s => isApproved(s) && frameMatches(s, lang)).length;
  check(lang.educatorReviewed === true, `${lang.name}: letter lists and grouping reviewed by an educator`);
  check(strokes === letters.length, `${lang.name}: approved stroke order for every letter (${strokes} of ${letters.length})`);
  check(read(`content/words/${code}.json`).status === 'educator-reviewed', `${lang.name}: example words reviewed by an educator`);
  if (code !== 'en') check(review[code]?.status === 'native-reviewed', `${lang.name}: interface translation reviewed by a native speaker`);
}
check(review.en?.status === 'native-reviewed', 'English: interface wording reviewed');
const manual = [
  'Recorded letter pronunciations by native speakers (today: device voice or a family’s own recording)',
  'Testing on real iPhones, iPads and Android phones, with a stylus, VoiceOver and TalkBack',
  'Testing with children and parents; tune the tracing pass thresholds on real handwriting',
  'Privacy policy, terms and children’s-privacy review by a lawyer (COPPA, GDPR, India DPDP, store kids rules)',
  'Accounts, sign-in, password recovery and cloud sync (needs a Supabase project; no client code exists yet)',
  'Run supabase/tests/rls_isolation.sql on the real Supabase project',
  'Subscriptions, restore purchases and server-side receipt checks (needs Apple and Google developer accounts; not built)',
  'Native iOS and Android packaging, signing and store listings (not built)',
  'Public web address with HTTPS, and a first run of the GitHub workflows',
];
console.log(`Release check: ${open.length + manual.length} open item(s)\n`);
if (open.length) console.log('Open, checked from the repository:\n' + open.map(t => `  [ ] ${t}`).join('\n') + '\n');
console.log('Open, needs a person to confirm (this script cannot check them):\n' + manual.map(t => `  [ ] ${t}`).join('\n'));
if (done.length) console.log('\nDone:\n' + done.map(t => `  [x] ${t}`).join('\n'));
process.exit(open.length + manual.length ? 1 : 0);
