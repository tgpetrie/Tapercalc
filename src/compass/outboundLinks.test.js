// Outbound links must be clean: no tracking or referral tags, whatever the host.
// Runs with `npm test` and before every `npm run build` (see "prebuild" in package.json),
// so a tagged link fails the Vercel build instead of reaching people in crisis.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const SCANNED = ['src', 'public', 'index.html'];
const EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.html', '.json', '.webmanifest']);

// Query parameter names that only exist to track or attribute a click.
const TRACKING_NAMES = new Set([
  'fbclid', 'gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'yclid', 'twclid', 'ttclid',
  'mc_cid', 'mc_eid', 'igshid', 'srsltid', 'mkt_tok', '_hsenc', '_hsmi',
  'ref', 'ref_src', 'ref_url', 'referrer', 'si', 'source',
]);
const TRACKING_PREFIXES = ['utm_', 'oai_', 'pk_', 'mtm_'];
const TRACKING_SUFFIXES = ['_link_source', '_referrer'];
// Values that show a link was copied out of an AI chat tool.
const AI_TOOL_VALUE = /chatgpt|openai|perplexity|claude\.ai|anthropic|gemini|copilot|model_response/i;
// Phone and text links may carry a prefilled message body and nothing else.
const PHONE_SCHEMES = new Set(['tel:', 'sms:']);
const PHONE_ALLOWED = new Set(['body']);

const URL_PATTERN = /\b(?:https?|tel|sms|mailto):[^\s"'`<>)\]]+/g;

function files(path) {
  const full = join(ROOT, path);
  if (statSync(full, { throwIfNoEntry: false })?.isDirectory()) {
    return readdirSync(full).flatMap(name => files(join(path, name)));
  }
  return EXTENSIONS.has(extname(path)) && !path.endsWith('outboundLinks.test.js') ? [path] : [];
}

function isTracking(name) {
  const key = name.toLowerCase();
  return TRACKING_NAMES.has(key)
    || TRACKING_PREFIXES.some(prefix => key.startsWith(prefix))
    || TRACKING_SUFFIXES.some(suffix => key.endsWith(suffix));
}

function linkProblems(raw) {
  const literal = raw.split('${')[0].replace(/[.,;]+$/, '');
  let url;
  try { url = new URL(literal); } catch { return []; }
  const problems = [];
  for (const [name, value] of new URLSearchParams(url.search)) {
    if (PHONE_SCHEMES.has(url.protocol) && !PHONE_ALLOWED.has(name.toLowerCase())) {
      problems.push(`${url.protocol} link carries "${name}"`);
    } else if (isTracking(name)) {
      problems.push(`tracking parameter "${name}"`);
    } else if (AI_TOOL_VALUE.test(value)) {
      problems.push(`"${name}" names an AI tool`);
    }
  }
  return problems;
}

test('the checker catches tags it is meant to catch', () => {
  assert.ok(linkProblems('tel:988?oai_link_source=model_response_hotline').length);
  assert.ok(linkProblems('sms:988?ref=x').length);
  assert.ok(linkProblems('https://988lifeline.org/?utm_source=chatgpt.com').length);
  assert.ok(linkProblems('https://example.org/page?via=perplexity').length);
  assert.ok(linkProblems('https://www.youtube.com/watch?v=abc&si=xyz').length);
  assert.deepEqual(linkProblems('tel:988'), []);
  assert.deepEqual(linkProblems('sms:988?body=hello'), []);
  assert.deepEqual(linkProblems('https://www.youtube.com/watch?v=abc'), []);
  assert.deepEqual(linkProblems('https://dailymed.nlm.nih.gov/dailymed/lookup.cfm?setid=abc'), []);
});

test('no shipped link carries a tracking or referral tag', () => {
  const found = [];
  for (const file of SCANNED.flatMap(files)) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    for (const match of text.matchAll(URL_PATTERN)) {
      for (const problem of linkProblems(match[0])) {
        const line = text.slice(0, match.index).split('\n').length;
        found.push(`${relative(ROOT, join(ROOT, file))}:${line} ${match[0]} (${problem})`);
      }
    }
  }
  assert.deepEqual(found, [], `Remove these tags from outbound links:\n${found.join('\n')}`);
});
