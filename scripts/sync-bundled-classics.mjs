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
  'https://github.com/lijingmt/guowubushi-fasting/releases/download/classics-audio-vol3-buddhist-daoist/manifest-vol3-buddhist-daoist.json',
];

fs.mkdirSync(DEST_DIR, { recursive: true });

async function main() {
  const bundled = [];
  for (const mUrl of MANIFEST_URLS) {
    const res = await fetch(mUrl);
    if (!res.ok) throw new Error(`Manifest fetch failed ${mUrl}: ${res.status}`);
    const manifest = await res.json();
    const tag = manifest.version || mUrl.split('/').slice(-2, -1)[0];
    for (const t of manifest.tracks || []) {
      if (t.bundled) bundled.push({ ...t, releaseTag: t.releaseTag || tag });
    }
  }
  let okCount = 0;
  for (const t of bundled) {
    const outPath = path.join(DEST_DIR, t.filename);
    if (fs.existsSync(outPath)) {
      const sha = crypto.createHash('sha256').update(fs.readFileSync(outPath)).digest('hex');
      if (sha === t.sha256) {
        okCount++;
        continue;
      }
    }
    const url = `https://github.com/lijingmt/guowubushi-fasting/releases/download/${t.releaseTag}/${encodeURIComponent(t.filename)}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`Download failed ${t.filename}: ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    if (sha !== t.sha256) throw new Error(`SHA-256 mismatch for ${t.filename}`);
    fs.writeFileSync(outPath, buf);
    okCount++;
  }
  console.log(`Synced ${okCount}/${bundled.length} bundled stereo classics.`);
}

main().catch((err) => { console.error(err); process.exit(1); });
