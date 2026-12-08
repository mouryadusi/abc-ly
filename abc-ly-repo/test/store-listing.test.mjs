import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const L = JSON.parse(readFileSync(new URL('../store/listing.json', import.meta.url), 'utf8'));
for (const store of ['apple', 'googlePlay']) {
  test(`${store} listing fits the published length limits (count in characters)`, () => {
    for (const [k, max] of Object.entries(L.limits[store])) {
      assert.ok(L[store][k] !== undefined, `${store}.${k} missing`);
      assert.ok([...L[store][k]].length <= max, `${store}.${k} is ${[...L[store][k]].length}, limit ${max}`);
    }
  });
}
test('keywords have no spaces after commas and no repeats', () => {
  const k = L.apple.keywords.split(',');
  assert.equal(L.apple.keywords, k.map(s => s.trim()).join(','));
  assert.equal(new Set(k.map(s => s.toLowerCase())).size, k.length);
});
test('the listing keeps the honest disclosures and makes no unverifiable claims', () => {
  for (const text of [L.apple.description, L.googlePlay.fullDescription]) {
    assert.match(text, /not been reviewed by native-speaker/i);
    assert.match(text, /not strong security/i);
    assert.doesNotMatch(text, /\b(best|number one|#1|certified|approved|COPPA|GDPR|compliant|guaranteed|100%)\b/i);
  }
  assert.match(L._status, /DRAFT/);
});
