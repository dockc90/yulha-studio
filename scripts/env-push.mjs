import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import dotenv from 'dotenv';

const ROOT_DIR = process.cwd();
const IS_WIN = process.platform === 'win32';
const NPX_BIN = IS_WIN ? 'npx.cmd' : 'npx';
const DEFAULT_VERCEL_PROJECT = process.env.VERCEL_PROJECT_NAME || 'yulha-studio';

const VALID_ENV_KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const PUBLIC_CLIENT_KEY_RE = /^(NEXT_PUBLIC_|VITE_)/;
const SYSTEM_KEY_PATTERNS = [/^VERCEL$/, /^VERCEL_/, /^TURBO_/, /^NX_/];

function isSystemKey(key) {
  return SYSTEM_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

function isPublicClientKey(key) {
  return PUBLIC_CLIENT_KEY_RE.test(key);
}

function runNpx(args, options = {}) {
  const { input, stdio = ['pipe', 'pipe', 'pipe'] } = options;

  const result = IS_WIN
    ? spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', NPX_BIN, ...args], {
        cwd: ROOT_DIR,
        input,
        stdio,
        encoding: 'utf8',
      })
    : spawnSync(NPX_BIN, args, {
        cwd: ROOT_DIR,
        input,
        stdio,
        encoding: 'utf8',
      });

  if (result.error) {
    throw result.error;
  }
  return result;
}

function redactSecrets(text, secretValues) {
  if (!text) return '';
  let masked = String(text);
  const candidates = [...new Set(secretValues)]
    .filter((v) => typeof v === 'string' && v.length >= 4)
    .sort((a, b) => b.length - a.length);

  for (const secret of candidates) {
    masked = masked.split(secret).join('[REDACTED]');
  }
  return masked;
}

function hasUserKeys(filePath) {
  const parsed = dotenv.parse(fs.readFileSync(filePath, 'utf8'));
  return Object.entries(parsed).some(
    ([key, value]) => VALID_ENV_KEY_RE.test(key) && !isSystemKey(key) && value !== '',
  );
}

function resolveEnvFile() {
  const fileFlagIdx = process.argv.indexOf('--file');
  if (fileFlagIdx !== -1 && process.argv[fileFlagIdx + 1]) {
    const customPath = path.resolve(ROOT_DIR, process.argv[fileFlagIdx + 1]);
    if (!fs.existsSync(customPath)) {
      throw new Error(`Env file not found: ${path.relative(ROOT_DIR, customPath)}`);
    }
    return { envPath: customPath, label: path.relative(ROOT_DIR, customPath) };
  }

  const envLocalPath = path.join(ROOT_DIR, '.env.local');
  const envPath = path.join(ROOT_DIR, '.env');

  if (fs.existsSync(envLocalPath)) {
    if (hasUserKeys(envLocalPath)) {
      return { envPath: envLocalPath, label: '.env.local' };
    }
    if (fs.existsSync(envPath) && hasUserKeys(envPath)) {
      return {
        envPath,
        label: '.env (fallback: .env.local contains only system keys)',
      };
    }
    return { envPath: envLocalPath, label: '.env.local' };
  }

  if (fs.existsSync(envPath)) {
    return { envPath, label: '.env (fallback: .env.local not found)' };
  }

  throw new Error('Neither .env.local nor .env was found in the project root.');
}

function ensureVercelReady() {
  const whoami = runNpx(['vercel', 'whoami'], { stdio: ['ignore', 'pipe', 'pipe'] });
  if (whoami.status !== 0) {
    throw new Error(
      `Vercel CLI is not logged in. Run "${NPX_BIN} vercel login" first.`,
    );
  }

  const projectFile = path.join(ROOT_DIR, '.vercel', 'project.json');
  if (fs.existsSync(projectFile)) {
    return;
  }
  console.log(`[env:push] Linking Vercel project (${DEFAULT_VERCEL_PROJECT})...`);
  const res = runNpx(['vercel', 'link', '--project', DEFAULT_VERCEL_PROJECT, '--yes'], {
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    throw new Error(`vercel link failed with exit code ${res.status}`);
  }
}

function fetchExistingVercelEnvs() {
  const res = runNpx(['vercel', 'env', 'list', '--json']);
  if (res.status !== 0) {
    throw new Error(
      `vercel env list failed (exit ${res.status}). Ensure you are logged in with "${NPX_BIN} vercel login".`,
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(res.stdout);
  } catch {
    throw new Error('Failed to parse JSON output from vercel env list.');
  }

  const rawList = Array.isArray(parsed) ? parsed : parsed?.envs;
  if (!Array.isArray(rawList)) {
    throw new Error('Unexpected response shape from vercel env list.');
  }

  // Strip values immediately; retain only key and target environments.
  return rawList.map((item) => ({
    key: String(item.key || ''),
    target: Array.isArray(item.target) ? item.target.map((t) => String(t).toLowerCase()) : [],
  }));
}

function main() {
  const dryRun = process.argv.includes('--dry-run');
  const { envPath, label } = resolveEnvFile();

  console.log(`[env:push] Reading keys from ${label} (values are never printed)...`);
  const parsedEnv = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
  const entries = Object.entries(parsedEnv);
  const allSecretValues = entries.map(([, val]) => val).filter(Boolean);

  if (entries.length === 0) {
    console.log('[env:push] No environment keys found. Nothing to push.');
    return;
  }

  ensureVercelReady();
  console.log('[env:push] Inspecting existing Vercel environment variables...');
  const remoteEnvs = fetchExistingVercelEnvs();

  const added = [];
  const updated = [];
  const skippedShared = [];
  const skippedSystem = [];
  const skippedEmpty = [];
  const skippedInvalid = [];
  const failed = [];

  for (const [key, value] of entries) {
    if (!VALID_ENV_KEY_RE.test(key)) {
      skippedInvalid.push(key);
      continue;
    }

    if (isSystemKey(key)) {
      skippedSystem.push(key);
      continue;
    }

    if (value === undefined || value === '') {
      skippedEmpty.push(key);
      continue;
    }

    const matching = remoteEnvs.filter((e) => e.key === key);
    const devEntries = matching.filter((e) => e.target.includes('development'));
    const sharedDevEntry = devEntries.find((e) =>
      e.target.some((t) => t !== 'development'),
    );

    if (sharedDevEntry) {
      const otherTargets = sharedDevEntry.target.filter((t) => t !== 'development');
      skippedShared.push({ key, targets: otherTargets });
      console.log(
        `  SKIP   ${key} (shared with ${otherTargets.join(', ')} — protected)`,
      );
      continue;
    }

    const hasDevOnlyEntry = devEntries.length > 0;
    const typeArgs = isPublicClientKey(key)
      ? ['--type', 'config']
      : ['--no-sensitive'];

    if (dryRun) {
      const mode = isPublicClientKey(key) ? 'config' : 'development';
      console.log(
        `  DRY    ${key} -> ${hasDevOnlyEntry ? 'update' : 'add'} (development, ${mode})`,
      );
      continue;
    }

    if (hasDevOnlyEntry) {
      const updateArgs = [
        'vercel',
        'env',
        'update',
        key,
        '--environment',
        'development',
        ...(isPublicClientKey(key) ? ['--type', 'config'] : []),
        '--yes',
      ];
      const res = runNpx(updateArgs, { input: value });
      if (res.status === 0) {
        updated.push(key);
        console.log(`  UPDATE ${key} (development)`);
      } else {
        const msg = redactSecrets(
          (res.stderr || res.stdout || '').trim(),
          allSecretValues,
        );
        failed.push({ key, reason: msg || `exit ${res.status}` });
        console.error(
          `  FAIL   ${key} (update failed: ${msg || `exit ${res.status}`})`,
        );
      }
    } else {
      const addArgs = [
        'vercel',
        'env',
        'add',
        key,
        '--environment',
        'development',
        ...typeArgs,
        '--yes',
      ];
      const res = runNpx(addArgs, { input: value });
      if (res.status === 0) {
        added.push(key);
        console.log(`  ADD    ${key} (development)`);
      } else {
        const msg = redactSecrets(
          (res.stderr || res.stdout || '').trim(),
          allSecretValues,
        );
        failed.push({ key, reason: msg || `exit ${res.status}` });
        console.error(
          `  FAIL   ${key} (add failed: ${msg || `exit ${res.status}`})`,
        );
      }
    }
  }

  console.log('\n[env:push] Summary (target: Development only):');
  console.log(`  Added:   ${added.length}${added.length ? ` (${added.join(', ')})` : ''}`);
  console.log(`  Updated: ${updated.length}${updated.length ? ` (${updated.join(', ')})` : ''}`);
  if (skippedShared.length > 0) {
    console.log(
      `  Skipped (shared with Production/Preview): ${skippedShared.length} (${skippedShared
        .map((s) => `${s.key} [${s.targets.join('/')}]`)
        .join(', ')})`,
    );
  }
  if (skippedSystem.length > 0) {
    console.log(
      `  Skipped (system): ${skippedSystem.length} (${skippedSystem.join(', ')})`,
    );
  }
  if (skippedEmpty.length > 0) {
    console.log(
      `  Skipped (empty): ${skippedEmpty.length} (${skippedEmpty.join(', ')})`,
    );
  }
  if (skippedInvalid.length > 0) {
    console.log(
      `  Skipped (invalid key): ${skippedInvalid.length} (${skippedInvalid.join(', ')})`,
    );
  }
  if (failed.length > 0) {
    console.error(
      `  Failed:  ${failed.length} (${failed.map((f) => f.key).join(', ')})`,
    );
    process.exit(1);
  }
}

try {
  main();
} catch (err) {
  console.error(`[env:push] Error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
