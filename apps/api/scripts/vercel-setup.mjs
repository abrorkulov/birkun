// One-time Vercel + Neon setup for the BirKun API.  Usage: node apps/api/scripts/vercel-setup.mjs
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const scope = 'jahongirs-projects-9866319a';
const v = (args, input) => execSync(`npx -y vercel@latest ${args} --scope ${scope}`, {
  cwd: root, stdio: input === undefined ? 'inherit' : ['pipe', 'inherit', 'inherit'], input,
});
const step = (s) => console.log(`\n\x1b[33m== ${s} ==\x1b[0m`);

const only = process.argv[2]; // optional: link | neon | secrets | pull
if (!only || only === 'link') { step('Linking Vercel project birkun-api'); v('link --yes --project birkun-api'); }
if (!only || only === 'neon') { step('Provisioning Neon Postgres'); v('integration add neon --name birkun-db --no-env-pull'); }
if (!only || only === 'secrets') {
  step('Adding secrets');
  const f = join(root, '.env.secrets.tmp');
  if (!existsSync(f)) throw new Error('.env.secrets.tmp not found');
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.includes('='))) {
    const [k, ...rest] = line.split('=');
    for (const env of ['production', 'preview', 'development']) v(`env add ${k} ${env} --force`, rest.join('='));
    console.log(`  ${k} set`);
  }
}
if (!only || only === 'pull') { step('Pulling env to .env'); v('env pull .env --environment development --yes'); }
console.log('\n\x1b[32mDONE\x1b[0m');
