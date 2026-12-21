import { test } from 'node:test';
import { equal, match } from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/worker-revision.mjs', import.meta.url));
const sha = 'a'.repeat(40);

test('only a main build in Workers Builds can stamp the production revision', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'reading-stack-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, 'dist'));
  const revision = join(cwd, 'dist/revision.txt');
  function stamp(overrides) {
    return spawnSync(process.execPath, [script], {
      cwd, encoding: 'utf8',
      env: { WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main', WORKERS_CI_COMMIT_SHA: sha, ...overrides }
    });
  }

  for (const env of [{ WORKERS_CI_BRANCH: 'test' }, { WORKERS_CI_BRANCH: '' }, { WORKERS_CI: '' }, { WORKERS_CI_COMMIT_SHA: '' }]) {
    const result = stamp(env);
    equal(result.status, 1);
    match(result.stderr, /Refusing deployment/);
    equal(existsSync(revision), false);
  }
  const result = stamp({});
  equal(result.status, 0, result.stderr);
  equal(readFileSync(revision, 'utf8').trim(), sha);
});
