#!/usr/bin/env node
// Builds the deployable kiosk bundle: build/kiosk-package/newa-kiosk-<date>/ (+ .tar.gz)
//   dist/ (the built app), server.mjs, systemd units, launcher, SHA-256 manifest, deployment guide.
// Run `npm run build` first. See production/KIOSK_DEPLOYMENT.md.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(ROOT, 'dist');
if (!fs.existsSync(path.join(dist, 'sw.js'))) { console.error('dist/ is missing or incomplete: run `npm run build` first'); process.exit(1); }
const name = `newa-kiosk-${new Date().toISOString().slice(0, 10)}`;
const out = path.join(ROOT, 'build/kiosk-package', name);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.cpSync(dist, path.join(out, 'dist'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'scripts/kiosk-server.mjs'), path.join(out, 'server.mjs'));
fs.copyFileSync(path.join(ROOT, 'production/KIOSK_DEPLOYMENT.md'), path.join(out, 'DEPLOYMENT.md'));

const w = (f, s, mode) => { fs.writeFileSync(path.join(out, f), s); if (mode) fs.chmodSync(path.join(out, f), mode); };
w('newa-kiosk-server.service', `[Unit]
Description=Newa heritage kiosk local server (127.0.0.1:8080, no network)
After=local-fs.target

[Service]
ExecStart=/usr/bin/node /opt/newa-kiosk/server.mjs /opt/newa-kiosk/dist 8080
Restart=always
User=kiosk
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
`);
w('kiosk-launch.sh', `#!/bin/sh
# Chromium in kiosk mode on the local server. Run from the kiosk user's graphical session (autostart).
# Waits for the server, then relaunches the browser if it ever exits.
URL="http://127.0.0.1:8080/"
until wget -q -O /dev/null "$URL" 2>/dev/null || curl -fs -o /dev/null "$URL" 2>/dev/null; do sleep 1; done
BROWSER=$(command -v chromium || command -v chromium-browser || command -v google-chrome)
while true; do
  "$BROWSER" --kiosk --noerrdialogs --disable-infobars --no-first-run --disable-session-crashed-bubble \\
    --autoplay-policy=no-user-gesture-required --overscroll-history-navigation=0 --disable-pinch \\
    --disable-features=Translate,TouchpadOverscrollHistoryNavigation --check-for-update-interval=31536000 \\
    --password-store=basic --user-data-dir="$HOME/.newa-kiosk-profile" \\
    --window-size=1920,1080 --force-device-scale-factor=1 "$URL"
  sleep 2
done
`, 0o755);

// integrity manifest: lets the installer verify the copy on the device (sha256sum -c SHA256SUMS)
// Identical files (one licensed photo reused by several topics/scenes) are hard-linked, so the archive and the device
// store each image once; tar preserves hard links and `sha256sum -c` still checks every path.
const sums = [], firstBySha = new Map(); let linked = 0, saved = 0;
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else {
  const h = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'); sums.push(`${h}  ${path.relative(out, p)}`);
  const first = firstBySha.get(h);
  if (first && p.includes(`${path.sep}media${path.sep}`)) { saved += fs.statSync(p).size; fs.rmSync(p); fs.linkSync(first, p); linked++; } else if (!first) firstBySha.set(h, p);
} } };
walk(out);
console.log(`  ${linked} duplicate media files hard-linked (${(saved / 1048576).toFixed(0)} MB saved)`);
w('SHA256SUMS', sums.sort((a, b) => a.slice(66).localeCompare(b.slice(66))).join('\n') + '\n');
execFileSync('tar', ['-czf', `${name}.tar.gz`, name], { cwd: path.dirname(out) });
const size = fs.statSync(`${out}.tar.gz`).size;
console.log(`  ${sums.length} files → build/kiosk-package/${name}.tar.gz (${(size / 1048576).toFixed(0)} MB)`);
