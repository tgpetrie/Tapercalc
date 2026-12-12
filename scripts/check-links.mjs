// Opens every outbound https link the app ships and reports the ones that fail.
//   npm run check:links
// Needs network access, so it is not part of the build. Some sites refuse automated
// requests (403/429); those are listed separately to open by hand.
import { fileURLToPath } from 'node:url';
import { collectLinks } from '../src/compass/outboundLinks.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = /fonts\.(googleapis|gstatic)\.com|supabase\.co|localhost|example\.(org|com)|piece\.invalid|www\.w3\.org\/(1999|2000)\//;

const urls = new Set();
for (const { url } of await collectLinks(ROOT)) {
  if (!/^https?:\/\/[a-z0-9-]+\.[a-z0-9.-]+/i.test(url)) continue; // not a real address, such as a pattern in code
  if (!url.includes('${') && !SKIP.test(url)) urls.add(url);
}

// Only public https sites are requested, and every redirect is checked the same way,
// so a link in the source can't make this script call a service on your own network.
function isPublicHttps(address) {
  let url;
  try { url = new URL(address); } catch { return false; }
  if (url.protocol !== 'https:' || url.username || url.password) return false;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || /\.(localhost|local|internal|lan|home\.arpa)$/.test(host) || !host.includes('.') && !host.includes(':')) return false;
  const v4 = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254)
      || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127));
  }
  if (host.includes(':')) return !/^(::1?|::ffff:|f[cd]|fe[89ab])/i.test(host);
  return true;
}

async function check(url) {
  let current = url;
  try {
    for (let hop = 0; hop <= 5; hop += 1) {
      if (!isPublicHttps(current)) return { url, status: 0, error: `not a public https address: ${current}` };
      const response = await fetch(current, {
        redirect: 'manual',
        signal: AbortSignal.timeout(20000),
        headers: { 'user-agent': 'Mozilla/5.0 (Compass link check)' },
      });
      const next = response.headers.get('location');
      if (response.status < 300 || response.status >= 400 || !next) return { url, status: response.status };
      current = new URL(next, current).href;
    }
    return { url, status: 0, error: 'too many redirects' };
  } catch (error) {
    return { url, status: 0, error: error.cause?.code || error.name };
  }
}

const queue = [...urls];
const results = [];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) results.push(await check(queue.shift()));
}));

const broken = results.filter(r => r.status === 0 || (r.status >= 400 && ![401, 403, 429].includes(r.status)));
const refused = results.filter(r => [401, 403, 429].includes(r.status));
console.log(`Checked ${results.length} links: ${results.length - broken.length - refused.length} ok.`);
if (refused.length) {
  console.log(`\nRefused the automated check (open these by hand):`);
  for (const r of refused) console.log(`  ${r.status} ${r.url}`);
}
if (broken.length) {
  console.log(`\nBroken:`);
  for (const r of broken) console.log(`  ${r.status || r.error} ${r.url}`);
  process.exitCode = 1;
}
