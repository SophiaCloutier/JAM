<script setup lang="ts">
import { computed } from 'vue';
import { copy } from './copy';
import type { Invitation, EventDetails } from '../shared/types';
const props = defineProps<{ invitation: Invitation; now: number; busy: boolean; compact?: boolean }>();
const emit = defineEmits<{ respond: [action: string, invitation: string] }>();
const details = computed<EventDetails>(() => JSON.parse(props.invitation.details));
/** The wikiHow guide, shown only when its link really points at wikiHow over HTTPS. */
const guide = computed(() => {
  const g = details.value.guide;
  return g && /^https:\/\/([a-z0-9-]+\.)?wikihow\.[a-z]+\//.test(g.url) ? g : undefined;
});
const remaining = computed(() => Math.max(0, props.invitation.deadline - props.now));
const countdown = computed(
  () => `${Math.floor(remaining.value / 3600000)}h ${Math.floor(remaining.value / 60000) % 60}m`,
);
const day = computed(() => new Date(props.invitation.start).toLocaleDateString('en-US', {
  timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
}));
const clock = (n: number) => new Date(n).toLocaleTimeString('en-US', {
  timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit',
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
  <article class="invitation-tile stationery" :class="{ compact }">
    <div class="stationery-inner">
    <div class="tile-top">
      <p class="overline">{{ copy.invitationCard.overline }}</p>
      <span class="tile-status">{{ status }}</span>
    </div>
    <h2>{{ details.title }}</h2>
    <p class="blurb">{{ details.inviteBlurb }}</p>
    <dl class="invitation-facts">
      <div><dt>{{ copy.invitationCard.when }}</dt><dd>{{ day }}<span>{{ clock(invitation.start) }} – {{ clock(invitation.end) }} · {{ copy.invitationCard.timezone }}</span></dd></div>
      <div><dt>{{ copy.invitationCard.where }}</dt><dd>{{ details.venue }}<span>{{ details.area }}</span></dd></div>
    </dl>
    <p class="description">{{ details.description }}</p>
    <div v-if="!compact && (guide || details.steps?.length || details.supplies?.length)" class="invitation-plan">
      <section v-if="guide">
        <h3>{{ copy.invitationCard.steps }}</h3>
        <a class="invitation-guide" :href="guide.url" target="_blank" rel="noopener noreferrer"
          >{{ guide.title }}<span>{{ copy.invitationCard.guideSource }}</span></a
        >
      </section>
      <section v-else-if="details.steps?.length">
        <h3>{{ copy.invitationCard.steps }}</h3>
        <ol><li v-for="step in details.steps" :key="step">{{ step }}</li></ol>
      </section>
      <section v-if="details.supplies?.length">
        <h3>{{ copy.invitationCard.supplies }}</h3>
        <ul><li v-for="item in details.supplies" :key="item">{{ item }}</li></ul>
      </section>
    </div>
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
    </div>
  </article>
</template>
