<script setup lang="ts">
import { computed } from 'vue';
import { copy } from './copy';
import type { Invitation, EventDetails } from '../shared/types';
const props = defineProps<{ invitation: Invitation; now: number; busy: boolean; tone?: 'burgundy' | 'green' }>();
const emit = defineEmits<{ respond: [action: string, invitation: string] }>();
const details = computed<EventDetails>(() => JSON.parse(props.invitation.details));
const remaining = computed(() => Math.max(0, props.invitation.deadline - props.now));
const countdown = computed(
  () => `${Math.floor(remaining.value / 3600000)}h ${Math.floor(remaining.value / 60000) % 60}m`,
);
const date = (n: number) =>
  new Date(n).toLocaleString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
/** Tile overline in the approved style, e.g. "SAT, NOV 28 · 2:00 PM". */
const when = computed(() => {
  const d = new Date(props.invitation.start);
  const day = d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${day} · ${time}`.toUpperCase();
});
const status = computed(() =>
  props.invitation.reason === 'EVENT_CANCELLED'
    ? copy.invitationCard.cancelled
    : props.invitation.status === 'PENDING' && !remaining.value
      ? copy.invitationCard.expired
      : props.invitation.status.toLowerCase(),
);
</script>
<template>
  <article class="invitation-tile" :class="tone === 'green' ? 'green-tile' : 'burgundy-tile'">
    <div class="tile-top">
      <p class="overline">{{ when }}</p>
      <span class="tile-status">{{ status }}</span>
    </div>
    <h2>{{ details.title }}</h2>
    <span class="where">{{ details.venue }} · {{ details.area }}</span>
    <p class="blurb">{{ details.inviteBlurb }}</p>
    <p class="description">{{ details.description }}</p>
    <p class="tile-note">
      {{ copy.invitationCard.ends(new Date(invitation.end).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })) }} ·
      {{ date(invitation.start) }} · {{ Intl.DateTimeFormat().resolvedOptions().timeZone }}
    </p>
    <template v-if="invitation.status === 'PENDING' && remaining && invitation.active">
      <p class="tile-note">
        <span class="tile-countdown">{{ copy.invitationCard.toRespond(countdown) }}</span>
        {{ copy.invitationCard.commitment }}
      </p>
      <div class="tile-actions">
        <button
          class="solid-button"
          type="button"
          :disabled="busy"
          @click="emit('respond', 'accept', invitation.invitation)"
        >
          {{ copy.invitationCard.accept }}</button
        ><button
          class="outline-button"
          type="button"
          :disabled="busy"
          @click="emit('respond', 'decline', invitation.invitation)"
        >
          {{ copy.invitationCard.decline }}
        </button>
      </div>
    </template>
    <template v-else-if="invitation.status === 'ACCEPTED' && invitation.active">
      <p class="notice">
        <b>{{ copy.invitationCard.youreIn }}</b>
        {{
          details.status === 'CONFIRMED'
            ? copy.invitationCard.confirmed
            : copy.invitationCard.waitingForThree
        }}<span v-if="details.accepted !== undefined"> {{ copy.invitationCard.accepted(details.accepted) }}</span>
      </p>
      <div v-if="now < invitation.start" class="tile-actions">
        <button
          class="text-button"
          type="button"
          :disabled="busy"
          @click="emit('respond', 'cancel', invitation.invitation)"
        >
          {{ copy.invitationCard.cancelAttendance }}
        </button>
      </div>
    </template>
    <p v-else-if="invitation.reason === 'EVENT_CANCELLED'" class="notice">
      {{ copy.invitationCard.eventCancelled }}
    </p>
    <p v-else-if="invitation.status === 'ACCEPTED' && now >= invitation.end" class="notice">
      {{ copy.invitationCard.afterwards }}
    </p>
  </article>
</template>
