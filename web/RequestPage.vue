<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { api, ApiError } from './api';
import { copy } from './copy';
import PageHelp from './PageHelp.vue';
import DatePicker from './DatePicker.vue';
import SelectMenu from './SelectMenu.vue';
import { clock, isOpen, loadRequests, pretty, unmatchedMessage, type RequestView } from './requests';
import { useInterests } from './useInterests';
import { addDays, bostonTime, leadDays as LEAD_DAYS, localDay, locations, radii, reachableAreas } from '../shared/catalog';
// Default event length, for the client-side hint only; the server enforces EVENT_HOURS.
const EVENT_HOURS = 2;
const { tags, load: loadInterests } = useInterests();
const closed = ref<string[]>([]),
  requests = ref<RequestView[]>([]);
const date = ref(''),
  from = ref('13:00'),
  until = ref('17:00'),
  choice = ref(''),
  location = ref(locations[0].name),
  radius = ref(3);
const error = ref(''),
  notice = ref(''),
  busy = ref(false);
const earliest = computed(() => addDays(localDay(Date.now()), LEAD_DAYS));
const open = computed(() => requests.value.filter(isOpen));
const latest = computed(() => requests.value[0]);
const reachable = (place: string, miles: number) => reachableAreas(place, miles).length > 0;
type Field = 'choice' | 'date' | 'time' | 'radius';
/** Every client-side problem, keyed by the field to fix. Mirrors Matching.submit's rules; the server still decides. */
const problems = computed(() => {
  const e = copy.request.errors;
  const found: Partial<Record<Field, string>> = {};
  if (!tags.value.length) found.choice = copy.request.needInterests;
  else if (choice.value && !tags.value.includes(choice.value)) found.choice = e.choice;
  if (!date.value) found.date = e.noDate;
  else if (date.value < earliest.value) found.date = e.leadDays(LEAD_DAYS, pretty(earliest.value));
  else if (closed.value.includes(date.value)) found.date = e.closed(pretty(date.value));
  if (!from.value || !until.value) found.time = e.noTime;
  // Measured on the chosen day (or any day before one is chosen) so daylight-saving days count correctly.
  else if (bostonTime(date.value || earliest.value, until.value) - bostonTime(date.value || earliest.value, from.value) < EVENT_HOURS * 3600000)
    found.time = e.tooShort(EVENT_HOURS);
  if (!reachable(location.value, radius.value)) found.radius = e.noSpots(copy.common.miles(radius.value), location.value);
  return found;
});
/** Problems stay hidden while the form is being filled in, and appear (and clear as fixed) after a submit attempt. */
const showProblems = ref(false);
const problemFor = (field: Field) => (showProblems.value ? problems.value[field] : undefined);
const problemCount = computed(() => Object.keys(problems.value).length);
async function refresh() {
  const [pool] = await Promise.all([loadRequests(), loadInterests()]);
  closed.value = pool.closed;
  requests.value = pool.requests;
  // After an unmatched request, offer the same interest again; the user can change it.
  if (latest.value?.status === 'UNMATCHED' && !date.value) {
    choice.value = tags.value.includes(latest.value.selected) ? latest.value.selected : '';
    location.value = latest.value.location;
    radius.value = latest.value.radius;
  }
  if (choice.value && !tags.value.includes(choice.value)) choice.value = '';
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
const choiceOptions = computed(() => [
  { value: '', label: copy.request.surpriseOption },
  ...tags.value.map(t => ({ value: t, label: t })),
]);
const locationOptions = locations.map(l => ({ value: l.name, label: l.name }));
/** Distances with no meeting area in range are shown but cannot be picked. */
const radiusOptions = computed(() =>
  radii.map(r => {
    const label = copy.common.miles(r);
    return reachable(location.value, r)
      ? { value: r, label }
      : { value: r, label: copy.request.noSpotsOption(label), disabled: true };
  }),
);
// Moving "Near" can leave the chosen distance with nothing in range; step up to the nearest distance that works.
watch(location, place => {
  if (!reachable(place, radius.value)) radius.value = radii.find(r => reachable(place, r)) ?? radius.value;
});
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
    // No interests: point at the link to the interests page rather than the dropdown.
    const target = first === 'choice' && !tags.value.length ? '#request-interests-link' : focusTarget[first];
    document.querySelector<HTMLElement>(target)?.focus();
    return;
  }
  const day = date.value;
  return act(async () => {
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
      if (closed.value.includes(day)) throw new Error(copy.request.errors.closed(pretty(day)));
      if (open.value.length) throw new Error(copy.request.errors.alreadyOpen);
      throw e;
    }
    date.value = '';
    showProblems.value = false;
  }, copy.request.saved(pretty(day)));
}
onMounted(() => act(refresh, ''));
</script>
<template>
  <section class="hero">
    <div>
      <div class="title-with-help"><h1>{{ copy.request.title }}</h1><PageHelp topic="request" /></div>
      <p class="hero-copy">{{ copy.request.intro(LEAD_DAYS, EVENT_HOURS) }}</p>
    </div>
  </section>
  <p v-if="error" role="alert" class="notice error">{{ error }}</p>
  <p v-if="notice" role="status" class="notice">{{ notice }}</p>

  <article class="panel request-panel">
    <template v-if="open.length">
      <div v-for="r in open" :key="r.request" class="success-card" role="status">
        <p class="overline">{{ r.status === 'PENDING' ? copy.request.pendingOverline : copy.request.matchedOverline }}</p>
        <h3>{{ r.status === 'PENDING' ? copy.request.pendingHeading : copy.request.matchedHeading }}</h3>
        <p>
          {{ copy.request.summary(pretty(r.date), clock(r.start), clock(r.end), r.selected || copy.common.surpriseMe, r.radius, r.location)
          }}<template v-if="r.status === 'MATCHED'"><br />{{ copy.request.matchedNext }}</template>
        </p>
        <p v-if="r.status === 'PENDING'" class="form-hint">{{ copy.request.oneAtATime }}</p>
        <button
          v-if="r.status === 'PENDING'"
          type="button"
          :disabled="busy"
          @click="act(() => api('/requests/withdraw', { request: r.request }), copy.request.withdrawn)"
        >
          {{ copy.request.withdraw }}
        </button>
        <RouterLink v-else to="/invitations">{{ copy.request.goToInvitations }}</RouterLink>
      </div>
    </template>
    <form v-else class="request-form" novalidate @submit.prevent="submit">
      <p v-if="latest?.status === 'UNMATCHED'" class="notice" role="status">
        {{ unmatchedMessage(latest) }} {{ copy.request.unmatchedAgain }}
      </p>
      <div class="date-field" :class="{ invalid: problemFor('date') }">
        <span id="request-date-label">{{ copy.request.date }}</span>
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
            ><span>{{ copy.request.from }}</span
            ><input
              id="request-from"
              v-model="from"
              type="time"
              required
              :aria-invalid="!!problemFor('time')"
              :aria-describedby="problemFor('time') ? 'request-time-error' : undefined"
          /></label>
          <label
            ><span>{{ copy.request.until }}</span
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
        <span id="request-choice-label">{{ copy.request.what }}</span>
        <SelectMenu
          id="request-choice"
          v-model="choice"
          :options="choiceOptions"
          labelledby="request-choice-label"
          :describedby="problemFor('choice') ? 'request-choice-error' : undefined"
        />
        <p v-if="problemFor('choice')" id="request-choice-error" class="field-error">
          {{ problemFor('choice') }}
          <RouterLink v-if="!tags.length" id="request-interests-link" class="text-button" to="/interests">{{
            copy.request.goToInterests
          }}</RouterLink>
        </p>
      </div>
      <fieldset class="location-group">
        <legend>{{ copy.request.location }}</legend>
        <div class="time-row">
          <div class="date-field location-field">
            <span id="request-location-label">{{ copy.request.near }}</span>
            <SelectMenu id="request-location" v-model="location" :options="locationOptions" labelledby="request-location-label" />
          </div>
          <div class="date-field location-field" :class="{ invalid: problemFor('radius') }">
            <span id="request-radius-label">{{ copy.request.within }}</span>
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
        {{ copy.request.errors.fix(problemCount) }}
      </p>
      <button class="request-button" type="submit" :disabled="busy">
        {{ copy.request.submit }} <span aria-hidden="true">→</span>
      </button>
    </form>
  </article>
</template>
