// Builds the static export that Capacitor bundles into the iOS app (out/).
//
//   npm run build:app            the App Store build
//   npm run build:app -- --mock  a browser preview with a simulated App Store,
//                                for tests only: never ship it
//
// Next.js builds both targets in .next: run `npm run build` again before
// `npm start` once you have built the app.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'out');
const mock = process.argv.includes('--mock');

function run(command, args, env = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...env },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else yield path;
  }
}

function fail(message) {
  console.error(`\n[build-app] ${message}`);
  process.exit(1);
}

run(process.execPath, [join(root, 'scripts', 'copy-assets.mjs')]);
run(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'build'], {
  NEXT_PUBLIC_BUILD_TARGET: 'app',
  NEXT_PUBLIC_IAP_MOCK: mock ? '1' : '',
});

// The iOS router (ios/App/App/CapacitorView.swift) maps /a/b to a/b.html and
// falls back to 404.html; both locales' home pages must exist.
for (const page of ['index.html', 'en.html', '404.html', 'istatistik.html', 'en/statistics.html']) {
  if (!existsSync(join(out, page))) fail(`out/${page} is missing.`);
}

// The test store must never reach the App Store, and the app must never load
// Google tags (App Store privacy label: no tracking).
const forbidden = [
  ...(mock ? [] : [['[Test store]', 'the simulated App Store']]),
  ['googletagmanager.com', 'a Google tag'],
  ['pagead2.googlesyndication.com', 'AdSense'],
];
let bytes = 0;
let count = 0;
for (const path of files(out)) {
  bytes += statSync(path).size;
  count += 1;
  if (!/\.(html|js|txt)$/.test(path)) continue;
  const text = readFileSync(path, 'utf8');
  for (const [needle, what] of forbidden) {
    if (text.includes(needle)) fail(`${path.slice(root.length + 1)} contains ${what} (${needle}).`);
  }
}

console.log(
  `\n[build-app] out/: ${count} files, ${(bytes / 1048576).toFixed(1)} MB.` +
    (mock
      ? ' TEST BUILD with a simulated App Store: do not sync it into Xcode for release.'
      : ' Next: npm run cap:sync, then open ios/App/App.xcodeproj in Xcode.'),
);
