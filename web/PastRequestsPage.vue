<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { copy } from './copy';
import { clock, isOpen, loadRequests, pretty, type RequestView } from './requests';
const requests = ref<RequestView[]>([]),
  loading = ref(true),
  error = ref('');
const past = computed(() => requests.value.filter(r => !isOpen(r)));
onMounted(async () => {
  try {
    requests.value = (await loadRequests()).requests;
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
});
</script>
<template>
  <section class="hero">
    <div>
      <h1>{{ copy.history.title }}</h1>
      <p class="hero-copy">{{ copy.history.intro }}</p>
    </div>
  </section>
  <p v-if="error" role="alert" class="notice error">{{ error }}</p>
  <p v-if="loading" class="loading" role="status">{{ copy.common.loading }}</p>
  <article v-else-if="!past.length" class="panel">
    <p>{{ copy.history.empty }}</p>
  </article>
  <ul v-else class="panel history-list">
    <li v-for="r in past" :key="r.request">
      <b>{{ pretty(r.date) }}</b> · {{ clock(r.start) }} – {{ clock(r.end) }} · {{ r.selected || copy.common.surpriseMe }}
      <span class="tile-status">{{ copy.history.reason(r.reason || r.status) }}</span>
    </li>
  </ul>
</template>
