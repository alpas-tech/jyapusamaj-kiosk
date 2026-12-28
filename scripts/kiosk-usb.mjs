#!/usr/bin/env node
// Puts the newest content package on a USB drive, checks every file on the drive and ejects it.
// For a kiosk you cannot bring a computer to: plug the drive in, staff area → Content → Install.
//
//   npm run kiosk:usb -- /Volumes/NAME              newest package in build/content-package/
//   npm run kiosk:usb -- /Volumes/NAME --content DIR
//
// Other files on the drive are left alone; only a folder with the same package name is replaced.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2); const opt = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const fail = m => { console.error(`\n✗ ${m}`); process.exit(1); };
const vol = args.find(a => a.startsWith('/'));
if (!vol) {
  const vols = fs.readdirSync('/Volumes').filter(v => !/^Macintosh HD|^com\.apple|^Recovery|^Preboot/.test(v));
  fail(`Name the USB drive: npm run kiosk:usb -- /Volumes/<name>\nConnected volumes: ${vols.map(v => `/Volumes/${v}`).join(', ') || 'none'}`);
}
if (!vol.startsWith('/Volumes/') || !fs.existsSync(vol)) fail(`${vol} is not a connected drive.`);
const info = execFileSync('diskutil', ['info', vol], { encoding: 'utf8' });
if (/Internal:\s+Yes/.test(info) && !/Removable Media:\s+Removable/.test(info)) fail(`${vol} is an internal disk, not a USB drive.`);
const fsType = info.match(/File System Personality:\s+(.*)/)?.[1] ?? '?';

const content = opt('--content') ?? (() => { const d = path.join(ROOT, 'build/content-package'); return fs.readdirSync(d).map(f => path.join(d, f)).filter(f => fs.statSync(f).isDirectory() && fs.existsSync(path.join(f, 'manifest.sig'))).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]; })();
if (!content) fail('No content package found. Build it: node scripts/content-package.mjs build');
const name = path.basename(content), m = JSON.parse(fs.readFileSync(path.join(content, 'manifest.json'), 'utf8'));
const st = fs.statfsSync(vol), free = st.bavail * st.bsize;
console.log(`Drive: ${vol} (${fsType}), ${(free / 1e9).toFixed(1)} GB free`);
console.log(`Package: ${name}, ${m.fileCount} files, ${(m.totalBytes / 1e9).toFixed(1)} GB`);
if (!/FAT32|ExFAT|MS-DOS/i.test(fsType)) console.log(`  ! ${fsType} may not be readable by the kiosk. FAT32 is the safest (exFAT works on most boards).`);
const dest = path.join(vol, name), already = fs.existsSync(dest) ? Number(execFileSync('du', ['-sk', dest], { encoding: 'utf8' }).split('\t')[0]) * 1024 : 0;
if (free + already < m.totalBytes * 1.02) fail('Not enough space on the drive.');

console.log('\nCopying (about 5 to 20 minutes, depending on the drive)…');
fs.rmSync(dest, { recursive: true, force: true });
execFileSync('ditto', ['--norsrc', '--noextattr', '--noqtn', content, dest], { stdio: 'inherit' });
execFileSync('dot_clean', ['-m', dest]); // macOS ._ files would only clutter the drive
console.log('Checking every file on the drive…');
try { execFileSync('node', [path.join(ROOT, 'scripts/content-package.mjs'), 'verify', dest], { stdio: 'inherit' }); }
catch { fail('The copy on the drive is not complete or not intact. Try again, perhaps with another drive.'); }
try { execFileSync('diskutil', ['eject', vol], { stdio: 'ignore' }); console.log(`\n✓ ${name} is on the drive, checked, and the drive is ejected.`); }
catch { console.log(`\n✓ ${name} is on the drive and checked. Eject the drive before unplugging it.`); }
console.log('On the kiosk: plug it in → hold the top-left corner 5 seconds → PIN → Content → Install.');
