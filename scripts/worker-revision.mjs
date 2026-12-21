import { writeFile } from 'node:fs/promises';

const { WORKERS_CI, WORKERS_CI_BRANCH, WORKERS_CI_COMMIT_SHA } = process.env;
if (WORKERS_CI !== '1' || WORKERS_CI_BRANCH !== 'main' || !/^[a-f0-9]{40}$/.test(WORKERS_CI_COMMIT_SHA)) {
  console.error('Refusing deployment. Expected a main commit from Workers Builds.');
  process.exit(1);
}

await writeFile('dist/revision.txt', WORKERS_CI_COMMIT_SHA + '\n');
