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

function hasLocalGitChanges() {
  const res = runCommand('git', ['status', '--porcelain'], { capture: true });
  return res.stdout.trim().length > 0;
}

function needsNpmInstall(beforeHead, afterHead) {
  if (!fs.existsSync(path.join(ROOT_DIR, 'node_modules'))) {
    console.log('[sync] node_modules not found -> running npm install...');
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
    (file) => file === 'package-lock.json' || file === 'package.json',
  );
}

function ensureVercelReady() {
  const whoami = runCommand(NPX_BIN, ['vercel', 'whoami'], {
    capture: true,
    allowFail: true,
  });
  if (whoami.status !== 0) {
    throw new Error(
      `Vercel CLI is not logged in. Run "${NPX_BIN} vercel login" first, then re-run "${NPM_BIN} run sync".`,
    );
  }
  const user = (whoami.stdout || '').trim().split(/\r?\n/).pop();
  if (user) {
    console.log(`[sync] Vercel authenticated as: ${user}`);
  }

  const projectFile = path.join(ROOT_DIR, '.vercel', 'project.json');
  if (fs.existsSync(projectFile)) {
    return;
  }
  console.log(`[sync] Linking Vercel project (${DEFAULT_VERCEL_PROJECT})...`);
  runCommand(NPX_BIN, ['vercel', 'link', '--project', DEFAULT_VERCEL_PROJECT, '--yes']);
}

function main() {
  console.log('[sync] 1/3 Checking Git status & pulling latest code...');
  const beforeHead = getGitHead();
  if (hasLocalGitChanges()) {
    console.warn(
      '[sync] Uncommitted local changes detected -> skipping "git pull --ff-only".',
    );
    console.warn(
      '[sync] Commit or stash your local changes first, then re-run sync to pull latest code.',
    );
  } else {
    runCommand('git', ['pull', '--ff-only']);
  }
  const afterHead = getGitHead();

  console.log('[sync] 2/3 Checking dependencies...');
  if (needsNpmInstall(beforeHead, afterHead)) {
    console.log('[sync] Running npm install...');
    runCommand(NPM_BIN, ['install']);
  } else {
    console.log('[sync] package-lock.json unchanged and node_modules present -> skipping npm install.');
  }

  console.log('[sync] 3/3 Checking Vercel login/link & pulling Development env into .env.local...');
  ensureVercelReady();
  runCommand(NPX_BIN, ['vercel', 'env', 'pull', '.env.local', '--yes']);

  console.log('[sync] Done.');
}

try {
  main();
} catch (err) {
  console.error(`[sync] Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
