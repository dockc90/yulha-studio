import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT_DIR = process.cwd();
const IS_WIN = process.platform === 'win32';
const NPM_BIN = IS_WIN ? 'npm.cmd' : 'npm';
const NPX_BIN = IS_WIN ? 'npx.cmd' : 'npx';
const DEFAULT_VERCEL_PROJECT = process.env.VERCEL_PROJECT_NAME || 'yulha-studio';

function runCommand(command, args, options = {}) {
  const { capture = false, allowFail = false } = options;
  const stdio = capture ? ['ignore', 'pipe', 'pipe'] : 'inherit';

  const result =
    IS_WIN && /\.(cmd|bat)$/i.test(command)
      ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', command, ...args], {
          cwd: ROOT_DIR,
          stdio,
          encoding: 'utf8',
        })
      : spawnSync(command, args, {
          cwd: ROOT_DIR,
          stdio,
          encoding: 'utf8',
        });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0 && !allowFail) {
    const label = `${command} ${args.join(' ')}`;
    throw new Error(`Command failed (${result.status}): ${label}`);
  }

  return result;
}

function getGitHead() {
  const res = runCommand('git', ['rev-parse', 'HEAD'], { capture: true });
  return res.stdout.trim();
}

function needsNpmInstall(beforeHead, afterHead) {
  if (!fs.existsSync(path.join(ROOT_DIR, 'node_modules'))) {
    console.log('[sync] node_modules not found -> running npm install');
    return true;
  }
  if (beforeHead === afterHead) {
    return false;
  }
  const diff = runCommand('git', ['diff', '--name-only', beforeHead, afterHead], {
    capture: true,
  });
  const changedFiles = diff.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return changedFiles.some(
    (file) => file === 'package.json' || file === 'package-lock.json',
  );
}

function ensureVercelLinked() {
  const projectFile = path.join(ROOT_DIR, '.vercel', 'project.json');
  if (fs.existsSync(projectFile)) {
    return;
  }
  console.log(`[sync] Linking Vercel project (${DEFAULT_VERCEL_PROJECT})...`);
  runCommand(NPX_BIN, ['vercel', 'link', '--project', DEFAULT_VERCEL_PROJECT, '--yes']);
}

function main() {
  console.log('[sync] 1/3 Pulling latest code (git pull --ff-only)...');
  const beforeHead = getGitHead();
  runCommand('git', ['pull', '--ff-only']);
  const afterHead = getGitHead();

  console.log('[sync] 2/3 Checking dependencies...');
  if (needsNpmInstall(beforeHead, afterHead)) {
    console.log('[sync] Dependency manifest changed -> running npm install...');
    runCommand(NPM_BIN, ['install']);
  } else {
    console.log('[sync] package.json / package-lock.json unchanged -> skipping npm install.');
  }

  console.log('[sync] 3/3 Pulling Vercel Development env into .env.local...');
  ensureVercelLinked();
  runCommand(NPX_BIN, ['vercel', 'env', 'pull', '.env.local', '--yes']);

  console.log('[sync] Done.');
}

try {
  main();
} catch (err) {
  console.error(`[sync] Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
