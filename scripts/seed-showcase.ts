/** Explicit, one-time recording fixtures, not evidence of a real matching run.
 * Run inside the deployment with DEMO_SHOWCASE_PASSWORD set, or locally against
 * an explicitly selected demo database. Never runs as part of normal `start`.
 * Writes only dedicated demo-showcase identities; preserves all existing records.
 */
import { AuthenticatingConcept, AccountTaken } from '../src/concepts/Authenticating.ts';
import { CharacterizingConcept, ProfileExists } from '../src/concepts/Characterizing.ts';
import { AtomicState } from '../src/state.ts';
import { database, closeDatabase } from '../src/database.ts';
import { addDays, bostonTime, localDay } from '../shared/catalog.ts';

const email = 'demo-showcase-recording@example.edu';
const password = process.env.DEMO_SHOWCASE_PASSWORD;
if (!password || password.length < 10 || password.length > 128)
  throw new Error('Set DEMO_SHOWCASE_PASSWORD (10–128 characters) before running this seed.');

async function seed() {
  const markers = database().collection<{ _id: string; now: number; complete?: boolean }>('demo_showcase_seeds');
  const key = 'recording-v1';
  await markers.updateOne({ _id: key }, { $setOnInsert: { now: Date.now() } }, { upsert: true });
  const marker = (await markers.findOne({ _id: key }))!;
  if (marker.complete) {
    console.log('Recording fixtures already exist; existing responses/history preserved.');
    return;
  }
  const now = marker.now, day = localDay(now), hour = 3600000;
  const peers = ['demo-showcase-peer1@example.edu', 'demo-showcase-peer2@example.edu'];
  const accounts = new AuthenticatingConcept(), profiles = new CharacterizingConcept();
  for (const user of [email, ...peers]) {
    try { await accounts.register({ email: user, password: password! }); }
    catch (error) {
      if (!(error instanceof AccountTaken)) throw error;
      // Never take over an existing identity or change its password.
      await accounts.login({ email: user, password: password! });
    }
    try { await profiles.create({ user }); }
    catch (error) { if (!(error instanceof ProfileExists)) throw error; }
    for (const tag of ['scrapbooking', 'drawing', 'origami']) await profiles.addInterest({ user, tag });
  }

  const scenarios = [
    { id: 'upcoming', days: 2, tag: 'scrapbooking', title: 'Little pages, good company', status: 'PENDING', reason: '', eventStatus: 'FORMING' },
    { id: 'finished', days: -3, tag: 'drawing', title: 'Sketches over coffee', status: 'ACCEPTED', reason: '', eventStatus: 'DONE' },
    { id: 'declined', days: -6, tag: 'origami', title: 'Paper cranes and conversation', status: 'DECLINED', reason: '', eventStatus: 'DONE' },
    { id: 'cancelled', days: -9, tag: 'scrapbooking', title: 'A page from your week', status: 'CANCELLED', reason: 'EVENT_CANCELLED', eventStatus: 'CANCELLED' },
  ];
  const events = scenarios.map(s => {
    const start = bostonTime(addDays(day, s.days), '15:00');
    const event = `demo-showcase-${s.id}`;
    return {
      event, plan: 'demo-showcase-recording', group: `demo-showcase-group-${s.id}`,
      venue: 'Campus common room (demo)', area: 'Campus', tag: s.tag,
      start, end: start + 2 * hour, capacity: 3, status: s.eventStatus,
      accepted: s.id === 'upcoming' ? 2 : s.id === 'finished' ? 3 : 0,
      title: s.title, description: 'A relaxed creative afternoon with other beginners. This is a fictional recording example, not a venue booking.',
      inviteBlurb: 'Bring a little inspiration and make something together.',
      supplies: s.tag === 'origami' ? ['A few sheets of square paper', 'A folder for your creations'] : ['A notebook or sketchbook', 'Pencils and a few paper clippings'],
      steps: ['Introduce yourselves and share one idea.', 'Choose a small project to work on side by side.', 'Share what you made before heading home.'],
      members: [email, ...peers].map((invitee, i) => ({ invitee, request: `${event}-request-${i}` })),
    };
  });
  type Event = typeof events[number];
  const eventState = new AtomicState<{ events: Event[]; plans?: { plan: string; date: string }[]; reviews?: unknown[] }>(
    'event_generating', () => ({ events: [], plans: [], reviews: [] }),
  );
  // CAS updates append fixtures without replacing concurrent real user changes.
  await eventState.change(state => {
    for (const event of events) if (!state.events.some(e => e.event === event.event)) state.events.push(event);
  });

  const requests = scenarios.flatMap((s, index) => {
    const event = events[index]!;
    return event.members.map((member, i) => ({
      request: member.request, user: member.invitee, date: addDays(day, s.days),
      start: event.start, end: event.end, location: 'MIT campus', radius: 1, reachable: ['Campus'],
      selected: s.tag, interests: [s.tag], status: s.id === 'upcoming' ? 'MATCHED' : s.reason ? 'UNMATCHED' : 'CLOSED',
      cluster: event.group, reason: s.reason || (s.id === 'upcoming' ? '' : i === 0 ? s.status : 'ACCEPTED'),
      created: event.start - 3 * 86400000,
    }));
  });
  type Request = typeof requests[number];
  const matching = new AtomicState<{ requests: Request[]; clusters: unknown[]; runs: unknown[]; opened: string[] }>(
    'matching', () => ({ requests: [], clusters: [], runs: [], opened: [] }),
  );
  await matching.change(state => {
    for (const request of requests) if (!state.requests.some(r => r.request === request.request)) state.requests.push(request);
  });

  const invitations = database().collection('invitations');
  await invitations.createIndex({ invitee: 1, event: 1 }, { unique: true });
  await invitations.createIndex({ invitee: 1 }, { unique: true, partialFilterExpression: { active: true } });
  for (const [index, s] of scenarios.entries()) {
    const event = events[index]!;
    const { members, ...details } = event;
    for (const [i, member] of members.entries()) {
      await invitations.updateOne({ invitee: member.invitee, event: event.event }, { $setOnInsert: {
        invitation: `${event.event}-invitation-${i}`, invitee: member.invitee, event: event.event,
        request: member.request, start: event.start, end: event.end,
        deadline: s.id === 'upcoming' ? now + 6 * hour : event.start - 18 * hour,
        details: JSON.stringify(details), status: i === 0 ? s.status : s.reason ? 'CANCELLED' : 'ACCEPTED',
        active: s.id === 'upcoming', reason: s.reason,
      } }, { upsert: true });
    }
  }
  await markers.updateOne({ _id: key }, { $set: { complete: true } });
  console.log(`Recording account: ${email}. One pending invitation, three past invitations and four requests added.`);
  console.log('Two fictional peers have accepted the upcoming event. Accepting the recording invitation confirms it.');
}

try { await seed(); } finally { await closeDatabase(); }
