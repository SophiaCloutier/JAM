<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api } from './api';
import { copy } from './copy';
import { loadAdminEvents, pretty } from './requests';
import { addDays, leadDays, localDay } from '../shared/catalog';
const events = ref<Array<{ event: string; title: string; status: string }>>([]),
  busy = ref(false),
  error = ref(''),
  notice = ref(''),
  matchingDate = ref('');
const today = localDay(Date.now());
const earliest = computed(() => addDays(today, leadDays));
async function refresh() {
  const result = await loadAdminEvents();
  if (result === null) throw new Error(copy.errors.FORBIDDEN);
  events.value = result;
}
async function act(work: () => Promise<unknown>, message: string) {
  busy.value = true;
  error.value = notice.value = '';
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
onMounted(() => act(refresh, ''));
</script>
<template>
  <p v-if="error" role="alert" class="notice error">{{ error }}</p>
  <p v-if="notice" role="status" class="notice">{{ notice }}</p>
  <section class="panel admin-panel">
    <div class="panel-heading">
      <span class="panel-number">⚙</span>
      <div>
        <h2>{{ copy.admin.title }}</h2>
        <p>{{ copy.admin.intro(pretty(earliest)) }}</p>
      </div>
    </div>
    <button class="solid-button" type="button" :disabled="busy" @click="act(() => api('/admin/run'), copy.admin.ran)">
      {{ copy.admin.run }}
    </button>
    <form class="admin-date-form" @submit.prevent="act(() => api('/admin/run-date', { date: matchingDate }), copy.admin.ran)">
      <label for="matching-date">{{ copy.admin.date }}</label>
      <input id="matching-date" v-model="matchingDate" type="date" :min="addDays(today, 1)" required :disabled="busy" />
      <button class="outline-button" type="submit" :disabled="busy || !matchingDate">{{ copy.admin.runDate }}</button>
    </form>
    <p>{{ copy.admin.repeat }}</p>
    <div v-for="event in events" :key="event.event" class="admin-event">
      <b>{{ event.title }}</b> · {{ event.status
      }}<button
        v-if="['FORMING', 'CONFIRMED'].includes(event.status)"
        class="outline-button"
        type="button"
        :disabled="busy"
        @click="act(() => api('/admin/cancel', { event: event.event }), copy.admin.cancelled)"
      >
        {{ copy.admin.cancelEvent }}
      </button>
    </div>
  </section>
</template>
