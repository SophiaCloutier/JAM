<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { api } from './api';
import DatePicker from './DatePicker.vue';
import SelectMenu from './SelectMenu.vue';
import {
  addDays,
  bostonTime,
  leadDays as LEAD_DAYS,
  localDay,
  locations,
  radii,
  suggestedTags,
  didYouMean,
  normalizeTag,
  reachableAreas,
} from '../shared/catalog';
import { ApiError } from './api';
const emit = defineEmits<{ openInvitations: [] }>();
type RequestView = {
  request: string;
  date: string;
  start: number;
  end: number;
  selected: string;
  location: string;
  radius: number;
  status: string;
  reason: string;
};
// Default event length, for the client-side hint only; the server enforces EVENT_HOURS.
const EVENT_HOURS = 2;
const tags = ref<string[]>([]),
  /** Custom interests stay on screen after being deselected (until reload) so they can be reselected. */
  customs = ref<string[]>([]),
  pending = ref(new Set<string>()),
  custom = ref(''),
  interestError = ref(''),
  closed = ref<string[]>([]),
  requests = ref<RequestView[]>([]);
const date = ref(''),
  from = ref('13:00'),
  until = ref('17:00'),
  choice = ref(''),
  location = ref(locations[0].name),
  radius = ref(3);
const error = ref(''),
  notice = ref(''),
  busy = ref(false),
  admin = ref(false),
  events = ref<Array<{ event: string; title: string; status: string }>>([]);
const earliest = computed(() => addDays(localDay(Date.now()), LEAD_DAYS));
const open = computed(() => requests.value.filter(r => r.status === 'PENDING' || r.status === 'MATCHED'));
const latest = computed(() => requests.value[0]);
const past = computed(() => requests.value.filter(r => !open.value.includes(r)));
/** Client-side check mirrors the server rule so mistakes show before submitting; the server still decides. */
const MAX_INTERESTS = 12;
const reachable = (place: string, miles: number) => reachableAreas(place, miles).length > 0;
type Field = 'choice' | 'date' | 'time' | 'radius';
/** Every client-side problem, keyed by the field to fix. Mirrors Matching.submit's rules; the server still decides. */
const problems = computed(() => {
  const found: Partial<Record<Field, string>> = {};
  if (!tags.value.length) found.choice = 'Pick at least one interest in "Your creative interests" first.';
  else if (choice.value && !tags.value.includes(choice.value))
    found.choice = 'Pick one of your interests, or choose Surprise me.';
  if (!date.value) found.date = 'Choose a date.';
  else if (date.value < earliest.value)
    found.date = `Requests need ${LEAD_DAYS} days' notice. Choose ${pretty(earliest.value)} or later.`;
  else if (closed.value.includes(date.value))
    found.date = `Matching for ${pretty(date.value)} has already happened. Choose a later date.`;
  if (!from.value || !until.value) found.time = 'Enter both times.';
  // Measured on the chosen day (or any day before one is chosen) so daylight-saving days count correctly.
  else if (bostonTime(date.value || earliest.value, until.value) - bostonTime(date.value || earliest.value, from.value) < EVENT_HOURS * 3600000)
    found.time = `Give at least ${EVENT_HOURS} hours of free time, ending after it starts.`;
  if (!reachable(location.value, radius.value))
    found.radius = `No JAM spots within ${radius.value} ${radius.value === 1 ? 'mile' : 'miles'} of ${location.value}. Choose a larger distance.`;
  return found;
});
/** Problems stay hidden while the form is being filled in, and appear (and clear as fixed) after a submit attempt. */
const showProblems = ref(false);
const problemFor = (field: Field) => (showProblems.value ? problems.value[field] : undefined);
const problemCount = computed(() => Object.keys(problems.value).length);
function pretty(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
function clock(time: number) {
  return new Date(time).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/New_York',
  });
}
function unmatchedMessage(r: RequestView) {
  const when = pretty(r.date);
  return (
    (
      {
        NO_MATCH: `We couldn't find a group for ${when}.`,
        NO_VENUE: `No venue was free for your group on ${when}.`,
        EVENT_CANCELLED: `Your JAM on ${when} was cancelled because not enough people confirmed.`,
        TOO_LATE: `Matching could not run in time for ${when}.`,
      } as Record<string, string>
    )[r.reason] ?? `We couldn't place you on ${when}.`
  );
}
async function refresh() {
  const [profile, pool] = await Promise.all([
    api<{ profile: { interests: string } }>('/profile/mine'),
    api<{ pool: { requests: string }; closed: { dates: string } }>('/requests/mine'),
  ]);
  closed.value = JSON.parse(pool.closed.dates);
  tags.value = JSON.parse(profile.profile.interests);
  rememberCustoms(tags.value);
  requests.value = JSON.parse(pool.pool.requests);
  // After an unmatched request, offer the same interest again; the user can change it.
  if (latest.value?.status === 'UNMATCHED' && !date.value) {
    choice.value = tags.value.includes(latest.value.selected) ? latest.value.selected : '';
    location.value = latest.value.location;
    radius.value = latest.value.radius;
  }
  if (choice.value && !tags.value.includes(choice.value)) choice.value = '';
  try {
    const result = await api<{ admin: { events: string } }>('/admin/events');
    admin.value = true;
    events.value = JSON.parse(result.admin.events);
  } catch {
    admin.value = false;
  }
}
async function act(work: () => Promise<unknown>, message: string) {
  busy.value = true;
  error.value = '';
  notice.value = '';
  try {
    await work();
    await refresh();
    notice.value = message;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
const suggestion = computed(() => didYouMean(custom.value));
const interestChoices = computed(() => [...new Set([...suggestedTags, ...customs.value, ...tags.value])]);
const choiceOptions = computed(() => [
  { value: '', label: 'Surprise me (any of my interests)' },
  ...tags.value.map(t => ({ value: t, label: t })),
]);
const locationOptions = locations.map(l => ({ value: l.name, label: l.name }));
/** Distances with no meeting area in range are shown but cannot be picked. */
const radiusOptions = computed(() =>
  radii.map(r => {
    const label = `${r} ${r === 1 ? 'mile' : 'miles'}`;
    return reachable(location.value, r)
      ? { value: r, label }
      : { value: r, label: `${label} · no JAM spots this close`, disabled: true };
  }),
);
// Moving "Near" can leave the chosen distance with nothing in range; step up to the nearest distance that works.
watch(location, place => {
  if (!reachable(place, radius.value)) radius.value = radii.find(r => reachable(place, r)) ?? radius.value;
});
function rememberCustoms(list: string[]) {
  for (const t of list) if (!suggestedTags.includes(t) && !customs.value.includes(t)) customs.value.push(t);
}
/** Toggles one interest in place: no page-wide busy state, no refetch, no banner. Reverts and reports on failure. */
async function toggleInterest(value: string) {
  if (pending.value.has(value)) return;
  const removing = tags.value.includes(value);
  interestError.value = '';
  if (!removing && tags.value.length >= MAX_INTERESTS) {
    interestError.value = `You can pick up to ${MAX_INTERESTS} interests. Deselect one to add another.`;
    return;
  }
  const before = tags.value;
  pending.value.add(value);
  tags.value = removing ? tags.value.filter(t => t !== value) : [...tags.value, value];
  if (removing && choice.value === value) choice.value = '';
  try {
    const { tag } = await api<{ tag: string }>(removing ? '/profile/removeInterest' : '/profile/addInterest', { tag: value });
    // The server may normalize a tag (alias or typo); show what it stored.
    if (!removing && tag !== value) tags.value = [...new Set(tags.value.map(t => (t === value ? tag : t)))];
    rememberCustoms(tags.value);
  } catch (e) {
    tags.value = before;
    interestError.value =
      e instanceof ApiError && e.status === 400
        ? 'Interests must be 2–40 characters and start with a letter.'
        : (e as Error).message;
  } finally {
    pending.value.delete(value);
  }
}
/** The custom box only ever adds; toggling there would silently remove an interest the user retyped. */
function addCustom(value: string) {
  custom.value = '';
  if (tags.value.includes(normalizeTag(value))) {
    notice.value = `"${normalizeTag(value)}" is already one of your interests.`;
    return;
  }
  return toggleInterest(normalizeTag(value));
}
const focusTarget: Record<Field, string> = {
  choice: '#request-choice',
  date: '#request-date',
  time: '#request-from',
  radius: '#request-radius',
};
async function submit() {
  if (problemCount.value) {
    showProblems.value = true;
    const first = (['date', 'time', 'choice', 'radius'] as Field[]).find(f => problems.value[f])!;
    await nextTick();
    // No interests: send the user to the interests panel rather than the dropdown.
    const target = first === 'choice' && !tags.value.length ? '.interest-list button' : focusTarget[first];
    document.querySelector<HTMLElement>(target)?.focus();
    return;
  }
  const day = date.value;
  return act(
    async () => {
      try {
        await api('/requests/submit', {
          date: day,
          start: bostonTime(day, from.value),
          end: bostonTime(day, until.value),
          selected: choice.value,
          location: location.value,
          radius: radius.value,
        });
      } catch (e) {
        // The server only says "conflict": refresh to learn whether the date closed or a request is already open.
        if (!(e instanceof ApiError) || e.status !== 409) throw e;
        await refresh();
        if (closed.value.includes(day))
          throw new Error(`Matching for ${pretty(day)} has already happened. Choose a later date.`);
        if (open.value.length) throw new Error('You already have an open request. Withdraw it to choose a different date.');
        throw e;
      }
      date.value = '';
      showProblems.value = false;
    },
    `Request saved for ${pretty(day)}. You'll get an invitation if a group forms.`,
  );
}
onMounted(() => act(refresh, ''));
</script>
<template>
  <section class="hero">
    <div>
      <h1>What are you up for?</h1>
      <p class="hero-copy">Choose your interests, then tell us when you’re free.</p>
    </div>
  </section>
  <p v-if="error" role="alert" class="notice error">{{ error }}</p>
  <p v-if="notice" role="status" class="notice">{{ notice }}</p>

  <section class="planner-grid">
    <article class="panel interests-panel">
      <div class="panel-heading">
        <span class="panel-number">01</span>
        <div>
          <h2>Your creative interests</h2>
          <p>No experience needed. Pick up to 12.</p>
        </div>
      </div>
      <div class="interest-list">
        <button
          v-for="item in interestChoices"
          :key="item"
          type="button"
          :class="{ selected: tags.includes(item) }"
          :aria-pressed="tags.includes(item)"
          @click="toggleInterest(item)"
        >
          {{ item }}
        </button>
      </div>
      <form class="add-interest" @submit.prevent="addCustom(custom)">
        <label for="new-interest">Something else?</label>
        <input
          id="new-interest"
          v-model="custom"
          maxlength="40"
          minlength="2"
          required
          placeholder="Your creative interest"
        />
        <button>Add interest</button>
        <p v-if="suggestion" class="suggestion" role="status">
          Did you mean <b>{{ suggestion }}</b
          >?<button type="button" class="text-button" @click="addCustom(suggestion)">
            Use {{ suggestion }}
          </button>
        </p>
      </form>
      <p v-if="interestError" class="field-error" role="alert">{{ interestError }}</p>
      <p class="selection-count">{{ tags.length }} of {{ MAX_INTERESTS }} selected</p>
    </article>

    <article class="panel request-panel">
      <div class="panel-heading">
        <span class="panel-number">02</span>
        <div>
          <h2>Request a JAM</h2>
          <p>
            Pick a date at least {{ LEAD_DAYS }} days ahead and at least {{ EVENT_HOURS }} hours of free time. Times are
            Boston time.
          </p>
        </div>
      </div>

      <template v-if="open.length">
        <div v-for="r in open" :key="r.request" class="success-card" role="status">
          <p class="overline">{{ r.status === 'PENDING' ? 'WAITING FOR MATCHING' : 'MATCHED' }}</p>
          <h3>{{ r.status === 'PENDING' ? 'We’re mixing your next JAM.' : 'You have a group.' }}</h3>
          <p>
            {{ pretty(r.date) }}, {{ clock(r.start) }} – {{ clock(r.end) }} · {{ r.selected || 'Surprise me' }} · within
            {{ r.radius }} mi of {{ r.location
            }}<template v-if="r.status === 'MATCHED'"><br />Open Invitations to respond.</template>
          </p>
          <p v-if="r.status === 'PENDING'" class="form-hint">
            You can have one request at a time. Withdraw this one to choose a different date.
          </p>
          <button
            v-if="r.status === 'PENDING'"
            type="button"
            :disabled="busy"
            @click="
              act(
                () => api('/requests/withdraw', { request: r.request }),
                'Request withdrawn. You can choose a new date.',
              )
            "
          >
            Withdraw request
          </button>
          <button v-else type="button" @click="emit('openInvitations')">Go to invitations</button>
        </div>
      </template>
      <form v-else novalidate @submit.prevent="submit">
        <p v-if="latest?.status === 'UNMATCHED'" class="notice" role="status">
          {{ unmatchedMessage(latest) }} Choose another date below. You can keep the same interest or pick a new one.
        </p>
        <div class="date-field" :class="{ invalid: problemFor('date') }">
          <span id="request-date-label">Date</span>
          <DatePicker
            id="request-date"
            v-model="date"
            :min="earliest"
            :closed="closed"
            labelledby="request-date-label"
            :describedby="problemFor('date') ? 'request-date-error' : undefined"
          />
          <p v-if="problemFor('date')" id="request-date-error" class="field-error">{{ problemFor('date') }}</p>
        </div>
        <div :class="{ invalid: problemFor('time') }">
          <div class="time-row">
            <label
              ><span>Free from</span
              ><input
                id="request-from"
                v-model="from"
                type="time"
                required
                :aria-invalid="!!problemFor('time')"
                :aria-describedby="problemFor('time') ? 'request-time-error' : undefined"
            /></label>
            <label
              ><span>Free until</span
              ><input
                id="request-until"
                v-model="until"
                type="time"
                required
                :aria-invalid="!!problemFor('time')"
                :aria-describedby="problemFor('time') ? 'request-time-error' : undefined"
            /></label>
          </div>
          <p v-if="problemFor('time')" id="request-time-error" class="field-error">{{ problemFor('time') }}</p>
        </div>
        <div class="date-field" :class="{ invalid: problemFor('choice') }">
          <span id="request-choice-label">What do you want to do?</span>
          <SelectMenu
            id="request-choice"
            v-model="choice"
            :options="choiceOptions"
            labelledby="request-choice-label"
            :describedby="problemFor('choice') ? 'request-choice-error' : undefined"
          />
          <p v-if="problemFor('choice')" id="request-choice-error" class="field-error">{{ problemFor('choice') }}</p>
        </div>
        <fieldset class="location-group">
          <legend>Location</legend>
          <div class="time-row">
            <div class="date-field location-field">
              <span id="request-location-label">Near</span>
              <SelectMenu id="request-location" v-model="location" :options="locationOptions" labelledby="request-location-label" />
            </div>
            <div class="date-field location-field" :class="{ invalid: problemFor('radius') }">
              <span id="request-radius-label">Within</span>
              <SelectMenu
                id="request-radius"
                v-model="radius"
                :options="radiusOptions"
                labelledby="request-radius-label"
                :describedby="problemFor('radius') ? 'request-radius-error' : undefined"
              />
              <p v-if="problemFor('radius')" id="request-radius-error" class="field-error">{{ problemFor('radius') }}</p>
            </div>
          </div>
        </fieldset>
        <p v-if="showProblems && problemCount" class="field-error" role="alert">
          {{ problemCount === 1 ? 'Fix the highlighted field' : `Fix the ${problemCount} highlighted fields` }} to request your
          JAM.
        </p>
        <button class="request-button" type="submit" :disabled="busy">
          Request my JAM <span aria-hidden="true">→</span>
        </button>
      </form>

      <details v-if="past.length" class="past-requests">
        <summary>Previous requests</summary>
        <p v-for="r in past" :key="r.request">
          {{ pretty(r.date) }} · {{ r.selected || 'Surprise me' }} · {{ r.reason.replaceAll('_', ' ').toLowerCase() }}
        </p>
      </details>
    </article>
  </section>

  <section v-if="admin" class="panel admin-panel">
    <div class="panel-heading">
      <span class="panel-number">03</span>
      <div>
        <h2>Matching controls</h2>
        <p>
          Matching runs automatically the day before each date. Run it now to match every waiting date up to
          {{ pretty(earliest) }}.
        </p>
      </div>
    </div>
    <button
      class="solid-button"
      type="button"
      :disabled="busy"
      @click="act(() => api('/admin/run'), 'Matching finished. Unmatched people were asked to choose another date.')"
    >
      Run matching
    </button>
    <div v-for="event in events" :key="event.event" class="admin-event">
      <b>{{ event.title }}</b> · {{ event.status
      }}<button
        v-if="['FORMING', 'CONFIRMED'].includes(event.status)"
        class="outline-button"
        type="button"
        :disabled="busy"
        @click="
          act(
            () => api('/admin/cancel', { event: event.event }),
            'Event cancelled. Its participants were asked to choose another date.',
          )
        "
      >
        Cancel event
      </button>
    </div>
  </section>
</template>
