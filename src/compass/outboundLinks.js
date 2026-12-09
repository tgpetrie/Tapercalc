// Finds the outbound links the app ships and flags tracking or referral tags on them.
// Used by outboundLinks.test.js (run before every build) and scripts/check-links.mjs.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SCANNED = ['src', 'public', 'index.html'];
const EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.html', '.json', '.webmanifest']);
// Modules whose exported link data is assembled from pieces (base + file name),
// so their final values are checked as well as their source text.
const DATA_MODULES = ['src/data/resources.js'];

// Query parameter names that only exist to track or attribute a click.
const TRACKING_NAMES = new Set([
  'fbclid', 'gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'yclid', 'twclid', 'ttclid',
  'mc_cid', 'mc_eid', 'igshid', 'srsltid', 'mkt_tok', '_hsenc', '_hsmi',
  'ref', 'ref_src', 'ref_url', 'referrer', 'referer', 'referral', 'si', 'source',
]);
const TRACKING_PREFIXES = ['utm_', 'oai_', 'pk_', 'mtm_'];
const TRACKING_SUFFIXES = ['_link_source', '_referrer'];
// Values that show a link was copied out of an AI chat tool.
const AI_TOOL_VALUE = /chatgpt|openai|perplexity|claude\.ai|anthropic|gemini|copilot|model_response/i;
// Phone and text links may carry a prefilled message body and nothing else.
const PHONE_SCHEMES = new Set(['tel:', 'sms:']);
const PHONE_ALLOWED = new Set(['body']);

// Parentheses are allowed inside a URL (DOIs use them); an unbalanced closing one is trimmed.
const URL_PATTERN = /\b(?:https?|tel|sms|mailto):[^\s"'`<>\]]+/gi;
// A quoted piece that carries a query string but no scheme, such as a file name added to a base URL.
const QUERY_PIECE_PATTERN = /(["'`])([^"'`\s]*\?[^"'`\s]*=[^"'`\s]*)\1/g;

function isTracking(name) {
  const key = name.toLowerCase();
  return TRACKING_NAMES.has(key)
    || TRACKING_PREFIXES.some(prefix => key.startsWith(prefix))
    || TRACKING_SUFFIXES.some(suffix => key.endsWith(suffix));
}

function trimUrl(raw) {
  let url = raw.replace(/[.,;]+$/, '');
  while (url.endsWith(')') && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) {
    url = url.slice(0, -1).replace(/[.,;]+$/, '');
  }
  return url;
}

function normalize(raw) {
  return trimUrl(raw)
    .replace(/\$\{[^}]*\}/g, 'x')
    .replace(/&amp;|&#0*38;|&#x0*26;/gi, '&');
}

export function linkProblems(raw) {
  let url;
  try { url = new URL(normalize(raw)); } catch { return []; }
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

/** Every link-like string in a piece of source text, with its line number. */
export function extractLinks(text) {
  const found = [];
  const lineOf = index => text.slice(0, index).split('\n').length;
  for (const match of text.matchAll(URL_PATTERN)) {
    found.push({ line: lineOf(match.index), url: trimUrl(match[0]) });
  }
  for (const match of text.matchAll(QUERY_PIECE_PATTERN)) {
    const piece = match[2];
    if (/^[a-z][a-z0-9+.-]*:/i.test(piece)) continue; // already found as a full link
    found.push({ line: lineOf(match.index), url: `https://piece.invalid/${piece.replace(/^\/+/, '')}` });
  }
  return found;
}

function files(root, path) {
  const full = join(root, path);
  const stat = statSync(full, { throwIfNoEntry: false });
  if (!stat) return [];
  if (stat.isDirectory()) return readdirSync(full).flatMap(name => files(root, join(path, name)));
  return EXTENSIONS.has(extname(path)) && !/outboundLinks(\.test)?\.js$/.test(path) ? [path] : [];
}

function strings(value, path, out) {
  if (typeof value === 'string') {
    if (/^(?:https?|tel|sms|mailto):/i.test(value)) out.push({ path, url: value });
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) strings(child, `${path}.${key}`, out);
  }
  return out;
}

/** All shipped links: from source text, and the assembled values of the data modules. */
export async function collectLinks(root) {
  const links = [];
  for (const file of SCANNED.flatMap(path => files(root, path))) {
    for (const { line, url } of extractLinks(readFileSync(join(root, file), 'utf8'))) {
      links.push({ where: `${file}:${line}`, url });
    }
  }
  for (const file of DATA_MODULES) {
    const module = await import(pathToFileURL(join(root, file)).href);
    for (const { path, url } of strings(module, file, [])) links.push({ where: path, url });
  }
  return links;
}
