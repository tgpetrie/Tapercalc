// Opens every outbound https link in src/ and reports the ones that fail.
//   npm run check:links
// Needs network access, so it is not part of the build. Some sites refuse automated
// requests (403/429); those are listed separately to open by hand.
import { fileURLToPath } from 'node:url';
import { collectLinks } from '../src/compass/outboundLinks.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SKIP = /fonts\.(googleapis|gstatic)\.com|supabase\.co|localhost|example\.(org|com)|piece\.invalid/;

const urls = new Set();
for (const { url } of await collectLinks(ROOT)) {
  if (/^https?:/.test(url) && !url.includes('${') && !SKIP.test(url)) urls.add(url);
}

async function check(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
      headers: { 'user-agent': 'Mozilla/5.0 (Compass link check)' },
    });
    return { url, status: response.status };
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
