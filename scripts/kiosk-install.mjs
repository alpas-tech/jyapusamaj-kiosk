#!/usr/bin/env node
// One command to put the kiosk app and its content on a kiosk connected to this computer by USB cable.
// No Google Drive, no download, no unzipping: everything goes straight from this computer to the kiosk.
//
//   npm run kiosk:install                        newest app in build/release/ and newest package in build/content-package/
//   npm run kiosk:install -- --app-only          update the app, send no content
//   npm run kiosk:install -- --content-only      send content only
//   npm run kiosk:install -- --no-lock           do not make the app device owner (test boards only)
//   npm run kiosk:install -- --apk FILE --content DIR
//
// The kiosk needs: USB debugging on (first time: developer options; later: staff area → Security → allow USB debugging),
// for a first install a factory reset without a Google account. After the content arrives, staff confirm it once on the
// screen (staff area → Content → Install, or the setup's content step): installing content always needs the PIN.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PKG = 'org.jyapusamaj.newa.kiosk';
const args = process.argv.slice(2); const flag = f => args.includes(f); const opt = f => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : null; };
const say = m => console.log(m), warn = m => console.log(`  ! ${m}`), fail = m => { console.error(`\n✗ ${m}`); process.exit(1); };

// ---- what to install
const newest = (dir, test) => fs.existsSync(dir) ? fs.readdirSync(dir).map(f => path.join(dir, f)).filter(test).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] : null;
const apk = flag('--content-only') ? null : opt('--apk') ?? (() => { const d = newest(path.join(ROOT, 'build/release'), f => fs.statSync(f).isDirectory()); return d && newest(d, f => f.endsWith('.apk')); })();
const content = flag('--app-only') ? null : opt('--content') ?? newest(path.join(ROOT, 'build/content-package'), f => fs.statSync(f).isDirectory() && fs.existsSync(path.join(f, 'manifest.sig')));
if (!flag('--content-only') && !apk) fail('No signed app found in build/release/. Build it: cd android && ./gradlew assembleRelease');
if (!flag('--app-only') && !content) fail('No content package found in build/content-package/. Build it: node scripts/content-package.mjs build');
const manifest = content && JSON.parse(fs.readFileSync(path.join(content, 'manifest.json'), 'utf8'));

// ---- adb
const sdk = (() => { try { return fs.readFileSync(path.join(ROOT, 'android/local.properties'), 'utf8').match(/sdk\.dir=(.*)/)?.[1]; } catch { return null; } })();
const ADB = [sdk && path.join(sdk, 'platform-tools/adb'), '/opt/homebrew/bin/adb', '/usr/local/bin/adb', 'adb'].find(f => f && (f === 'adb' || fs.existsSync(f)));
const adb = (...a) => execFileSync(ADB, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sh = cmd => { try { return adb('shell', cmd); } catch (e) { return (e.stdout || '') + (e.stderr || ''); } };

say('NEWA kiosk install\n');
let devices; try { devices = adb('devices').split('\n').slice(1).filter(l => l.trim()); } catch { fail('adb is not installed. Install Android platform-tools (brew install android-platform-tools).'); }
if (devices.length === 0) fail('No kiosk found. Connect the USB cable, turn on USB debugging and accept "Allow USB debugging" on the kiosk screen.');
if (devices.length > 1) fail('More than one Android device is connected. Leave only the kiosk connected.');
if (devices[0].includes('unauthorized')) fail('The kiosk has not allowed this computer yet: tap "Allow" on the kiosk screen, then run again.');

// ---- checks
const sdkInt = +sh('getprop ro.build.version.sdk'), release = sh('getprop ro.build.version.release');
say(`Kiosk: Android ${release} (API ${sdkInt}), ${sh('getprop ro.product.manufacturer')} ${sh('getprop ro.product.model')}`);
if (sdkInt < 26) fail('Android 8 or newer is needed.');
const size = sh('wm size').match(/(\d+)x(\d+)/g)?.pop(), density = sh('wm density').match(/(\d+)\s*$/)?.[1];
say(`Screen: ${size ?? '?'} at density ${density ?? '?'}`);
if (density && +density !== 160) warn(`The design expects density 160 on 1920×1080. Fix: adb shell wm density 160`);
const webview = sh('dumpsys webviewupdate').match(/Current WebView package \(name, version\): \([^,]+, ([\d.]+)/)?.[1];
if (webview) { say(`WebView: ${webview}`); if (+webview.split('.')[0] < 87) fail('The kiosk WebView is older than 87: the page would stay dark. Update the board firmware or WebView first.'); }
const freeKB = +(sh('df /data').split('\n').pop().trim().split(/\s+/)[3] ?? 0);
if (manifest) {
  const needGB = manifest.totalBytes / 1e9 * 1.1 + 0.5, freeGB = freeKB / 1e6;
  say(`Free storage: ${freeGB.toFixed(1)} GB; content ${(manifest.totalBytes / 1e9).toFixed(1)} GB`);
  if (freeGB < needGB) fail(`Not enough free storage on the kiosk: about ${needGB.toFixed(1)} GB is needed while the content is installed. Staff area → Content → Free unused space, or remove other files.`);
}

// ---- app
const installed = sh(`pm path ${PKG}`).startsWith('package:');
const owner = /Device Owner[\s\S]*?admin=ComponentInfo\{org\.jyapusamaj\.newa\.kiosk/.test(sh('dumpsys device_policy'));
if (apk) {
  say(`\nApp: ${path.basename(apk)} (${installed ? 'update' : 'first install'})`);
  try { adb('install', '-r', apk); say('  ✓ installed'); }
  catch (e) {
    const m = (e.stdout || '') + (e.stderr || '');
    if (/INSTALL_FAILED_UPDATE_INCOMPATIBLE|signatures do not match/i.test(m))
      fail('The kiosk has a version signed with another key (for example a test build). Remove it first: as device owner this usually means a factory reset, then run this again.');
    if (/INSTALL_FAILED_VERSION_DOWNGRADE/.test(m)) fail('The kiosk already has a newer app version. Raise versionCode in android/app/build.gradle and build again.');
    fail(`App install failed:\n${m.trim()}`);
  }
}
if (!owner && !flag('--no-lock') && (apk || installed)) {
  const r = sh(`dpm set-device-owner ${PKG}/.DeviceAdmin`);
  if (/Success/.test(r)) say('  ✓ locked as the kiosk app (device owner)');
  else if (/accounts/.test(r)) fail('The kiosk has a Google or other account. Remove all accounts (or factory reset without adding one), then run again.');
  else if (/users/.test(r)) fail('The kiosk has more than one user. Remove the other users or factory reset, then run again.');
  else fail(`Could not lock the kiosk (device owner):\n${r}\nWithout it the kiosk is only pinned, which is not enough for a public place.`);
} else if (owner) say('  ✓ already locked as the kiosk app');
// storage: reading USB drives, and keeping the content in shared storage so that it survives reinstalling the app
if (sdkInt >= 30) { sh(`appops set --uid ${PKG} MANAGE_EXTERNAL_STORAGE allow`); sh('appops write-settings'); }
else for (const p of ['READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE']) sh(`pm grant ${PKG} android.permission.${p}`);

// ---- content: a tar stream into the app's own incoming folder (adb push into it fails on Android 11+)
sh(`am start -n ${PKG}/.KioskActivity`); // the app must have run once so that its folder exists
if (content) {
  const name = path.basename(content), inc = `/sdcard/Android/data/${PKG}/files/incoming`;
  say(`\nContent: ${name} (${manifest.fileCount} files, ${(manifest.totalBytes / 1e9).toFixed(1)} GB). This takes about 5 to 15 minutes; do not unplug.`);
  await new Promise(r => setTimeout(r, 2500));
  sh(`mkdir -p ${inc} && rm -rf ${inc}/${name}`);
  await new Promise((resolve, reject) => {
    const tar = spawn('tar', ['--no-xattrs', '-chf', '-', '-C', path.dirname(content), name], { env: { ...process.env, COPYFILE_DISABLE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
    const push = spawn(ADB, ['shell', `tar -xf - -C ${inc} && chmod -R a+rwX ${inc}/${name}`], { stdio: ['pipe', 'inherit', 'inherit'] });
    let sent = 0, last = 0; tar.stdout.on('data', b => { sent += b.length; const pc = Math.floor(sent / manifest.totalBytes * 100); if (pc >= last + 5) { last = pc; process.stdout.write(`  ${Math.min(pc, 100)} %\r`); } });
    tar.stdout.pipe(push.stdin); push.on('close', c => c === 0 ? resolve() : reject(new Error(`copy failed (adb exit ${c})`)));
  }).catch(e => fail(`${e.message}. Check the cable and run again; the copy starts over.`));
  const want = +execFileSync('sh', ['-c', `find "${content}" -type f | wc -l`], { encoding: 'utf8' }).trim();
  const n = +sh(`find ${inc}/${name} -type f | wc -l`);
  if (n !== want) fail(`Only ${n} of ${want} files arrived. Run again.`);
  say(`  ✓ ${n} files on the kiosk`);
}

sh(`am start -n ${PKG}/.KioskActivity`);
say(`\nDone on this computer. On the kiosk screen:`);
if (content) say(installed ? `  • Hold the top-left corner 5 seconds → PIN → Content → Install next to ${manifest.version} → wait for "installed" → Close staff area.`
  : `  • Go through the setup; at the content step choose ${manifest.version} (from the computer) and install it.`);
say('  • Then check one museum object, one film and one narration with sound.');
say('  • Before opening: staff area → Security and system → USB debugging → Block.');
