import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const checkout = resolve(process.env.METEOR_CHECKOUT_DIR || process.env.METEOR_CHECKOUT || '../../meteor');
const windows = process.platform === 'win32';
const meteor = join(checkout, windows ? 'meteor.bat' : 'meteor');
const target = { darwin: 'tauri-macos', win32: 'tauri-windows', linux: 'tauri-linux' }[process.platform];
const [action, ...args] = process.argv.slice(2);

if (!existsSync(join(checkout, 'packages/tauri/package.js'))) {
  throw new Error('Set METEOR_CHECKOUT_DIR to the Meteor source checkout with packages/tauri.');
}

if (action === 'setup') {
  // Both companions need to match the experimental tool. Keep local paths out of the lockfile.
  const temp = mkdtempSync(join(tmpdir(), 'meteor-sweep-'));
  const npm = (args, stdio) => execFileSync(process.execPath, [process.env.npm_execpath, ...args], { stdio, encoding: 'utf8' });
  try {
    npm(['ci', '--no-audit', '--no-fund'], 'inherit');
    for (const name of ['tauri', 'rspack']) {
      const source = join(checkout, 'npm-packages', `meteor-${name}`);
      const archive = npm(['pack', '--silent', '--pack-destination', temp, source]).trim();
      const dest = join('node_modules', '@meteorjs', name);
      mkdirSync(dest, { recursive: true });
      execFileSync('tar', ['-xzf', join(temp, archive), '--strip-components=1', '-C', dest]);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
} else {
  if (action !== 'browser' && !target) throw new Error('Unsupported desktop host.');
  if (!existsSync('node_modules/@meteorjs/tauri/project.cjs')) {
    throw new Error('Run npm run setup:checkout first.');
  }
  if (action !== 'browser') {
    execFileSync(process.execPath, ['node_modules/@tauri-apps/cli/tauri.js', 'icon',
      'public/meteor.svg', '--output', '.meteor/local/sweep-icons']);
  }
  const commands = {
    browser: ['run'],
    desktop: ['run', target],
    android: ['run', 'tauri-android'],
    ios: ['run', 'tauri-ios'],
    smoke: ['run', target, '--once', '--port=127.0.0.1:3415', '--extra-packages=sweep-smoke'],
    build: ['build', '--directory', `--platforms=${target}`],
    'build-android': ['build', '--directory', '--platforms=tauri-android'],
    'build-ios': ['build', '--directory', '--platforms=tauri-ios'],
  };
  const child = spawn(meteor, [...commands[action], ...args], { stdio: 'inherit', shell: windows });
  child.on('exit', code => { process.exitCode = code ?? 1; });
  process.on('SIGTERM', () => child.kill('SIGTERM'));
}
