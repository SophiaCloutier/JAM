<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { copy } from './copy';
import PageHelp from './PageHelp.vue';
import RequestTile from './RequestTile.vue';
import { activeInvitationCount, isOpen, loadRequests, type RequestView } from './requests';
const invitations = ref(0),
  openRequest = ref<RequestView>(),
  celebrating = ref(false);
/** The count this browser last showed, so the delivery animation plays once per new invitation, not on every visit. */
const SEEN_KEY = 'jam-seen-invitations';
let celebrateTimer: ReturnType<typeof setTimeout>;
/** Confetti and sparkles for the delivery animation: x/y are where each piece lands, d its delay. */
const confetti = Array.from({ length: 18 }, (_, i) => ({
  sparkle: i % 3 === 0,
  x: Math.round(Math.cos((i / 18) * Math.PI) * (90 + (i % 4) * 30)),
  y: Math.round(-30 - Math.sin((i / 18) * Math.PI) * (50 + (i % 3) * 25)),
  r: (i % 2 ? 1 : -1) * (180 + i * 25),
  d: (i % 6) * 0.04,
  c: ['var(--cornflower)', 'var(--alert)', 'var(--cream)', 'var(--petal)', 'var(--amethyst)', 'var(--moss)'][i % 6],
}));
function celebrate() {
  clearTimeout(celebrateTimer);
  celebrating.value = false;
  requestAnimationFrame(() => (celebrating.value = true));
  celebrateTimer = setTimeout(() => (celebrating.value = false), 1800);
}
/** Keeps the envelope's bubble current: new invitations appear without a reload. A failed check keeps the last count. */
function checkInvitations() {
  activeInvitationCount().then(count => {
    const seen = Number(localStorage.getItem(SEEN_KEY) ?? 0);
    if (count > seen) celebrate();
    localStorage.setItem(SEEN_KEY, String(count));
    invitations.value = count;
  }, () => {});
}
let poll: ReturnType<typeof setInterval>;
const onFocus = () => checkInvitations();
// Each hint loads on its own; a failure just leaves that tile without a hint.
onMounted(() => {
  checkInvitations();
  poll = setInterval(checkInvitations, 15000);
  window.addEventListener('focus', onFocus);
  loadRequests().then(r => (openRequest.value = r.requests.find(isOpen)), () => {});
});
onUnmounted(() => {
  clearInterval(poll);
  clearTimeout(celebrateTimer);
  window.removeEventListener('focus', onFocus);
});
</script>
<template>
  <section class="hero">
    <div>
      <h1>{{ copy.home.title }}</h1>
      <div class="byline"><p class="hero-copy">{{ copy.home.intro }}</p><PageHelp topic="home" /></div>
    </div>
  </section>
  <nav class="home-grid" :aria-label="copy.common.homeLabel">
    <RequestTile
      :status="openRequest && (openRequest.status === 'MATCHED' ? copy.home.requestMatched : copy.home.requestWaiting)"
    />
    <RouterLink class="home-tile envelope-tile" :class="{ celebrating }" to="/invitations">
      <!-- Envelope flap and an incoming arrow, drawn behind the text. -->
      <svg class="envelope-flap" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="0,0 50,100 100,0" />
      </svg>
      <svg class="envelope-arrow" viewBox="0 0 48 56" aria-hidden="true">
        <polygon points="14,1 34,1 34,27 46,27 24,54 2,27 14,27" />
      </svg>
      <span v-if="celebrating" class="confetti" aria-hidden="true"
        ><span
          v-for="(piece, i) in confetti"
          :key="i"
          :class="piece.sparkle ? 'sparkle' : 'piece'"
          :style="{ '--x': `${piece.x}px`, '--y': `${piece.y}px`, '--r': `${piece.r}deg`, '--d': `${piece.d}s`, '--c': piece.c }"
          >{{ piece.sparkle ? '✦' : '' }}</span
        ></span
      >
      <Transition name="pop">
        <span v-if="invitations" :key="invitations" class="envelope-bubble" :aria-label="copy.home.activeCount(invitations)">{{
          invitations
        }}</span>
      </Transition>
      <span class="home-tile-label">{{ copy.home.invitations.label }}</span>
      <span class="home-tile-hint">{{ copy.home.invitations.hint }}</span>
    </RouterLink>
  </nav>
</template>
