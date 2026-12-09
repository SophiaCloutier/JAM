/** Populate ordinary demo peers through a running app's public API.
 * Does not run matching, respond to invitations, or modify existing accounts.
 * Usage: bun run seed:demo https://jam.mit-sdg.dev [YYYY-MM-DD]
 * Credentials are saved under ignored tmp/ for the operator, never committed.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { addDays, bostonTime, isDay, leadDays, localDay } from '../shared/catalog.ts';

const target = process.argv[2];
if (!target) throw new Error('Pass the running app origin explicitly.');
const url = new URL(target);
if (url.pathname !== '/' || url.search || url.hash || url.username || url.password)
  throw new Error('Use an origin without path, query or credentials.');
if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost'))
  throw new Error('Use HTTPS, or http://localhost for local development.');
const origin = url.origin;
const batch = crypto.randomUUID().slice(0, 8);
const earliest = addDays(localDay(Date.now()), leadDays);
const posterDate = process.argv[3];
const date = posterDate ?? earliest;
if (!isDay(date) || date < earliest) throw new Error(`Choose a Boston calendar date on or after ${earliest}.`);
const password = `Jam-demo-${crypto.randomUUID()}`;
const groups = [
  { tag: 'guitar', from: '19:00', until: '22:00', location: 'Kendall Square', radius: 1 },
  { tag: 'knitting', from: '14:00', until: '17:00', location: 'Harvard Square', radius: 1 },
  { tag: 'painting', from: '10:00', until: '13:00', location: 'Downtown Boston', radius: 1 },
];
await mkdir('tmp', { recursive: true });
const manifestPath = `tmp/demo-${batch}.json`;
const manifest = { origin, date, batch, password, accounts: [] as Array<{ email: string; tag: string; state: string }> };
async function save() {
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
}
async function call(path: string, body: object, cookie = '') {
  const response = await fetch(`${origin}/api${path}`, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json', Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}. Partial progress saved in ${manifestPath}.`);
  return response;
}
await save();
const posterGroup = { tag: 'guitar', from: '10:00', until: '21:00', location: 'Kendall Square', radius: 3 };
for (const group of posterDate ? [posterGroup] : groups) {
  for (let i = 1; i <= (posterDate ? 2 : 4); i++) {
    const email = `demo-${batch}-${group.tag}${i}@example.edu`;
    const account = { email, tag: group.tag, state: 'creating' };
    manifest.accounts.push(account);
    await save();
    const registered = await call('/auth/register', { email, password });
    account.state = 'registered';
    await save();
    const cookie = registered.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
    if (!cookie) throw new Error(`No session cookie; see ${manifestPath}.`);
    try {
      await call('/profile/addInterest', { tag: group.tag }, cookie);
      await call('/requests/submit', {
        date, start: bostonTime(date, group.from), end: bostonTime(date, group.until),
        selected: group.tag, location: group.location, radius: group.radius,
      }, cookie);
      account.state = 'requested';
      await save();
    } finally {
      await call('/auth/logout', {}, cookie);
    }
  }
}
console.log(`Created ${manifest.accounts.length} fictional peers with pending requests for ${date} on ${origin}.`);
console.log(`Private sign-in details: ${manifestPath}. Matching and invitation responses were left for you.`);
