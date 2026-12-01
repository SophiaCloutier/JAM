<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, nextTick } from 'vue';
import { api } from './api';
import { copy } from './copy';
import InvitationCard from './InvitationCard.vue';
import PageHelp from './PageHelp.vue';
import WaitingArt from './WaitingArt.vue';
import type { Invitation } from '../shared/types';
const invitations = ref<Invitation[]>([]),
  busy = ref(false),
  loading = ref(true),
  error = ref(''),
  refreshError = ref(''),
  notice = ref(''),
  now = ref(Date.now());
const pendingAction = ref<{ action: string; invitation: string } | null>(null);
const dialog = ref<HTMLDialogElement | null>(null);
watch(pendingAction, async value => {
  await nextTick();
  if (value) dialog.value?.showModal();
  else dialog.value?.close();
});
const active = computed(() => invitations.value.filter(i => i.active));
const history = computed(() => invitations.value.filter(i => !i.active).sort((a, b) => b.start - a.start));
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const result = await api<{ inbox: { invitations: string } }>('/invitations/mine');
    const next: Invitation[] = JSON.parse(result.inbox.invitations);
    const live = await api<{ calendar: { events: { event: string; details: string }[] } }>('/events/mine');
    for (const invitation of next) {
      const event = live.calendar.events.find(e => e.event === invitation.event);
      if (event) invitation.details = event.details;
    }
    invitations.value = next;
    refreshError.value = '';
  } catch (e) {
    refreshError.value = (e as Error).message;
  } finally {
    refreshing = false;
    loading.value = false;
  }
}
async function respond(action: string, invitation: string) {
  pendingAction.value = { action, invitation };
}
async function confirm() {
  const choice = pendingAction.value;
  if (!choice) return;
  busy.value = true;
  error.value = '';
  notice.value = '';
  try {
    await api(`/invitations/${choice.action}`, { invitation: choice.invitation });
    notice.value = copy.invitations.done[choice.action];
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    pendingAction.value = null;
    await refresh();
    busy.value = false;
  }
}
let poll: ReturnType<typeof setInterval>, timer: ReturnType<typeof setInterval>;
onMounted(() => {
  void refresh();
  window.addEventListener('focus', refresh);
  poll = setInterval(refresh, 15000);
  timer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
});
onUnmounted(() => {
  window.removeEventListener('focus', refresh);
  clearInterval(poll);
  clearInterval(timer);
});
</script>
<template>
  <section class="invitations-view">
    <div class="current-invitation-section">
      <div class="invitations-heading">
        <div>
          <div class="title-with-help"><h1>{{ copy.invitations.title }}</h1><PageHelp topic="invitations" /></div>
          <p>{{ copy.invitations.intro }}</p>
        </div>
      </div>
      <p v-if="error || refreshError" class="notice error" role="alert">{{ error || refreshError }}</p>
      <p v-if="notice" class="notice" role="status">{{ notice }}</p>
      <p v-if="loading" class="loading" role="status">{{ copy.invitations.loading }}</p>
      <div v-else-if="!active.length" class="empty-invitation">
        <WaitingArt />
        <h2>{{ copy.invitations.emptyTitle }}</h2>
        <p>{{ copy.invitations.emptyBody }}</p>
        <RouterLink class="outline-button" to="/request">{{ copy.common.nav.request }}</RouterLink>
      </div>
      <div v-else class="current-invitations">
        <InvitationCard v-for="invitation in active" :key="invitation.invitation"
          :invitation="invitation" :now="now" :busy="busy" @respond="respond" />
      </div>
      <a v-if="history.length" class="past-invitations-link" href="#past-invitations">{{ copy.invitations.past(history.length) }} ↓</a>
    </div>
    <section v-if="history.length" id="past-invitations" class="past-invitations" aria-labelledby="past-title">
      <div class="past-heading"><h2 id="past-title">{{ copy.invitations.past(history.length) }}</h2><p>A little collection of your creative plans.</p></div>
      <div class="past-invitation-grid">
        <InvitationCard v-for="invitation in history" :key="invitation.invitation"
          :invitation="invitation" :now="now" :busy="busy" compact @respond="respond" />
      </div>
    </section>
    <dialog ref="dialog" class="confirm" aria-labelledby="confirm-title" @cancel="pendingAction = null">
      <template v-if="pendingAction"
        ><h2 id="confirm-title">
          {{ copy.invitations.confirmTitle[pendingAction.action] }}
        </h2>
        <p>
          {{ copy.invitations.confirmBody[pendingAction.action] }}
        </p>
        <div class="tile-actions">
          <button class="solid-button" type="button" autofocus :disabled="busy" @click="confirm">
            {{ busy ? copy.invitations.saving : copy.invitations.confirm }}</button
          ><button class="outline-button" type="button" :disabled="busy" @click="pendingAction = null">{{ copy.invitations.goBack }}</button>
        </div></template
      >
    </dialog>
  </section>
</template>
