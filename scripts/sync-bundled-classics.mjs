#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEST_DIR = path.resolve(__dirname, '../assets/classics_bundled_m4a');
const MANIFEST_URLS = [
  'https://github.com/lijingmt/guowubushi-fasting/releases/download/classics-audio-950-stereo/manifest-950-stereo.json',
  'https://github.com/lijingmt/guowubushi-fasting/releases/download/classics-audio-vol2-buddhist-daoist/manifest-vol2-buddhist-daoist.json',
];

fs.mkdirSync(DEST_DIR, { recursive: true });

async function main() {
  const allBundled = [];
  for (const url of MANIFEST_URLS) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Manifest fetch failed (${url}): HTTP ${res.status}`);
    const m = await res.json();
    for (const t of m.tracks || []) {
      if (t.bundled) allBundled.push(t);
    }
  }
  console.log(`Restoring ${allBundled.length} offline-bundled stereo .m4a classics...`);
  const queue = [...allBundled];
  let ok = 0;
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        const dst = path.join(DEST_DIR, item.filename);
        if (fs.existsSync(dst)) {
          const h = crypto.createHash('sha256').update(fs.readFileSync(dst)).digest('hex');
          if (h === item.sha256) { ok++; continue; }
        }
        const dlUrl = `https://github.com/lijingmt/guowubushi-fasting/releases/download/${item.releaseTag}/${encodeURIComponent(item.filename)}`;
        const r = await fetch(dlUrl);
        if (!r.ok) throw new Error(`Download failed (${item.filename}): HTTP ${r.status}`);
        fs.writeFileSync(dst, Buffer.from(await r.arrayBuffer()));
        ok++;
        if (ok % 25 === 0 || ok === allBundled.length) console.log(`Synced ${ok}/${allBundled.length}`);
      }
    })
  );
  console.log('Done restoring bundled offline classics!');
}

main().catch((e) => { console.error(e); process.exit(1); });
