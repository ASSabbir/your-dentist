// Picks one Unsplash photo for every slot in lib/imageSlots.js and saves the choice to lib/images.generated.json.
//
//   1. Put your key in .env.local:   UNSPLASH_ACCESS_KEY=your_access_key
//   2. Run:                          npm run images            (all slots)
//                                    npm run images -- hero-1  (just one slot, to swap its photo)
//
// Follows the Unsplash API guidelines: photos are hot-linked from images.unsplash.com, the photographer is credited
// in the footer, and the download endpoint is pinged once per chosen photo.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readEnv = (f) => {
  try {
    for (const line of fs.readFileSync(path.join(root, f), 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch {}
};
readEnv('.env.local');
readEnv('.env');
const KEY = process.env.UNSPLASH_ACCESS_KEY;
const API = process.env.UNSPLASH_API_BASE || 'https://api.unsplash.com';
if (!KEY) {
  console.error('Missing UNSPLASH_ACCESS_KEY. Add it to .env.local (see .env.example).');
  process.exit(1);
}
const { IMAGE_SLOTS } = await import(pathToFileURL(path.join(root, 'lib/imageSlots.js')).href);
const outFile = path.join(root, 'lib/images.generated.json');
let current = {};
try {
  current = JSON.parse(fs.readFileSync(outFile, 'utf8'));
} catch {}
const only = process.argv.slice(2);
const slots = Object.entries(IMAGE_SLOTS).filter(([k]) => !only.length || only.includes(k));
const headers = { Authorization: `Client-ID ${KEY}`, 'Accept-Version': 'v1' };
const used = new Set(
  Object.entries(current)
    .filter(([k]) => !only.includes(k))
    .map(([, v]) => v.id),
);
const utm = 'utm_source=your_dentist&utm_medium=referral';

for (const [slot, { query, orientation }] of slots) {
  const url = `${API}/search/photos?query=${encodeURIComponent(query)}&orientation=${orientation}&content_filter=high&per_page=12`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    console.error(
      `${slot}: Unsplash answered ${res.status}. ${res.status === 403 ? 'Rate limit reached (50 requests an hour). Run again later.' : ''}`,
    );
    break;
  }
  const { results = [] } = await res.json();
  const pick =
    results.find((r) => !used.has(r.id) && r.width >= 1600) || results.find((r) => !used.has(r.id));
  if (!pick) {
    console.warn(`${slot}: no result for "${query}"`);
    continue;
  }
  used.add(pick.id);
  await fetch(pick.links.download_location, { headers }).catch(() => {}); // required by the API guidelines
  current[slot] = {
    id: pick.id,
    url: pick.urls.raw,
    alt: pick.alt_description || pick.description || query,
    color: pick.color,
    credit: { name: pick.user.name, link: `${pick.user.links.html}?${utm}` },
  };
  console.log(`✓ ${slot.padEnd(22)} ${pick.user.name} (${query})`);
}
fs.writeFileSync(outFile, JSON.stringify(current, null, 2) + '\n');
console.log(`Saved ${Object.keys(current).length} photos to lib/images.generated.json`);
