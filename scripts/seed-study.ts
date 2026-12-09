/** Prepare fictional study accounts through the deployed public API.
 * Does not run matching or answer invitations. Credentials stay in ignored tmp/.
 * Usage: bun scripts/seed-study.ts https://jam.mit-sdg.dev 2026-12-08
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { addDays, bostonTime, isDay, leadDays, localDay } from '../shared/catalog.ts';

const [target, date] = process.argv.slice(2);
if (!target || !date || !isDay(date)) throw new Error('Pass an app origin and YYYY-MM-DD date.');
const url = new URL(target);
if (url.pathname !== '/' || url.search || url.hash || url.username || url.password ||
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost')))
  throw new Error('Use an HTTPS origin, or http://localhost.');
if (date < addDays(localDay(Date.now()), leadDays)) throw new Error('Date needs at least two Boston calendar days notice.');
const origin = url.origin, batch = crypto.randomUUID().slice(0, 8);
const password = `Jam-study-${crypto.randomUUID()}`;
type Account = { email: string; role: string; interests: string[]; state: string; request?: string };
const accounts: Account[] = [
  ...Array.from({ length: 4 }, (_, i) => ({ email: `study-${batch}-peer${i + 1}@example.edu`, role: 'peer', interests: ['painting', 'drawing'], state: 'planned' })),
  ...Array.from({ length: 2 }, (_, i) => ({ email: `study-${batch}-standby${i + 1}@example.edu`, role: `tasks-5-6-participant-${i + 1}`, interests: ['painting', 'drawing'], state: 'planned' })),
  { email: `study-${batch}-recovery1@example.edu`, role: 'task-7-participant-1', interests: ['cyanotype printmaking'], state: 'planned' },
  { email: `study-${batch}-recovery2@example.edu`, role: 'task-7-participant-2', interests: ['bookbinding'], state: 'planned' },
];
const manifestPath = `tmp/study-${batch}.json`;
const manifest = { origin, date, batch, password, createdAt: new Date().toISOString(), matchingTriggered: false, accounts };
await mkdir('tmp', { recursive: true });
const save = () => writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
async function call(path: string, body: object = {}, cookie = '') {
  const response = await fetch(`${origin}/api${path}`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type': 'application/json', Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}; partial progress: ${manifestPath}`);
  return response;
}
await save();
for (const account of accounts) {
  const response = await call('/auth/register', { email: account.email, password });
  account.state = 'registered';
  await save();
  const cookie = response.headers.getSetCookie().map(c => c.split(';')[0]).join('; ');
  if (!cookie) throw new Error(`No session cookie; see ${manifestPath}`);
  try {
    const pool = await (await call('/requests/mine', {}, cookie)).json() as { closed: { dates: string } };
    if ((JSON.parse(pool.closed.dates) as string[]).includes(date))
      throw new Error(`Matching for ${date} already ran. Cannot add study requests. Partial progress: ${manifestPath}`);
    for (const tag of account.interests) await call('/profile/addInterest', { tag }, cookie);
    const recovery = account.role.startsWith('task-7');
    await call('/requests/submit', {
      date, start: bostonTime(date, '13:00'), end: bostonTime(date, '17:00'),
      selected: recovery ? account.interests[0] : account.role === 'peer' ? 'painting' : '',
      location: 'MIT campus', radius: 3,
    }, cookie);
    account.state = 'submitted';
    await save();
    const result = await (await call('/requests/mine', {}, cookie)).json() as {
      pool: { requests: string };
    };
    const rows = JSON.parse(result.pool.requests) as Array<{ request: string; date: string; status: string }>;
    const pending = rows.find(r => r.date === date && r.status === 'PENDING');
    if (!pending) throw new Error(`Pending request not found for ${account.email}`);
    account.request = pending.request;
    account.state = 'verified-pending';
    await save();
  } finally {
    await call('/auth/logout', {}, cookie);
  }
}
console.log(`Prepared and read back ${accounts.length} pending study requests on ${origin} for ${date}.`);
console.log(`Private credentials and account roles: ${manifestPath}`);
console.log('Matching and invitation responses have NOT been run. Recovery accounts should get NO_MATCH after matching; verify before task 7.');
