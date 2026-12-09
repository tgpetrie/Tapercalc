// Outbound links must be clean: no tracking or referral tags, whatever the host.
// Runs with `npm test` and before every `npm run build` (see "prebuild" in package.json),
// so a tagged link fails the Vercel build instead of reaching people in crisis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { collectLinks, extractLinks, linkProblems } from './outboundLinks.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const flagged = text => extractLinks(text).flatMap(({ url }) => linkProblems(url));

test('the checker catches tags it is meant to catch', () => {
  assert.ok(linkProblems('tel:988?oai_link_source=model_response_hotline').length);
  assert.ok(linkProblems('sms:988?ref=x').length);
  assert.ok(linkProblems('https://988lifeline.org/?utm_source=chatgpt.com').length);
  assert.ok(linkProblems('https://example.org/page?via=perplexity').length);
  assert.ok(linkProblems('https://www.youtube.com/watch?v=abc&si=xyz').length);
  assert.ok(linkProblems('https://example.org/signup?referral=friend').length);
  assert.deepEqual(linkProblems('tel:988'), []);
  assert.deepEqual(linkProblems('sms:988?body=hello'), []);
  assert.deepEqual(linkProblems('https://www.youtube.com/watch?v=abc'), []);
  assert.deepEqual(linkProblems('https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=abc'), []);
});

test('the checker reads links the way the browser will', () => {
  // Parentheses inside a DOI, then a tag after them.
  assert.ok(flagged("'https://doi.org/10.1016/S0009-9236(98)90177-1?utm_source=x'").length);
  assert.deepEqual(flagged("['Study', 'https://doi.org/10.1016/S0009-9236(98)90177-1'],"), []);
  assert.deepEqual(flagged('(see https://example.org/page).'), []);
  // Static parameters after an interpolation.
  assert.ok(flagged('src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&ref=x`}').length);
  assert.deepEqual(flagged('src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&start=${startAt}`}'), []);
  // An upper-case scheme.
  assert.ok(flagged("'HTTPS://example.org/page?utm_source=x'").length);
  // An entity-encoded ampersand in an attribute.
  assert.ok(flagged('<a href="https://www.youtube.com/watch?v=abc&amp;si=xyz">').length);
  // A file name with its own query string, added to a base URL.
  assert.ok(flagged("base + 'guide.pdf?sfvrsn=1&utm_medium=email'").length);
  assert.deepEqual(flagged("base + 'guide.pdf?sfvrsn=4d0fef3c_8'"), []);
});

test('no shipped link carries a tracking or referral tag', async () => {
  const found = [];
  for (const { where, url } of await collectLinks(ROOT)) {
    for (const problem of linkProblems(url)) found.push(`${where} ${url} (${problem})`);
  }
  assert.deepEqual(found, [], `Remove these tags from outbound links:\n${found.join('\n')}`);
});
