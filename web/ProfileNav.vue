<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { copy } from './copy';
defineProps<{ user: string; admin: boolean }>();
defineEmits<{ logout: [] }>();
const route = useRoute();
const open = ref(false);
const root = ref<HTMLElement>();
const toggle = ref<HTMLButtonElement>();
watch(() => route.path, () => { open.value = false; });
function outside(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) open.value = false;
}
function escape() {
  if (!open.value) return;
  open.value = false;
  toggle.value?.focus();
}
function focusOut(event: FocusEvent) {
  if (!root.value?.contains(event.relatedTarget as Node)) open.value = false;
}
onMounted(() => document.addEventListener('pointerdown', outside));
onUnmounted(() => document.removeEventListener('pointerdown', outside));
</script>

<template>
  <nav class="site-nav" :aria-label="copy.common.nav.label">
    <div ref="root" class="profile-menu" @keydown.esc.stop="escape" @focusout="focusOut">
      <div class="profile-control">
        <RouterLink class="profile-link" to="/interests" :aria-label="`${user}: set your interests`">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></svg>
          <span class="profile-name">{{ user }}</span>
        </RouterLink>
        <button ref="toggle" class="profile-toggle" type="button" :aria-expanded="open" aria-controls="profile-links" aria-label="Open profile navigation" @click="open = !open">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
      </div>
      <div v-if="open" id="profile-links" class="profile-dropdown">
        <RouterLink to="/interests">{{ copy.common.nav.interests }}</RouterLink>
        <RouterLink to="/history">{{ copy.common.nav.history }}</RouterLink>
        <RouterLink to="/request">{{ copy.common.nav.request }}</RouterLink>
        <RouterLink to="/invitations">{{ copy.common.nav.invitations }}</RouterLink>
        <RouterLink v-if="admin" to="/admin">{{ copy.common.nav.admin }}</RouterLink>
        <button type="button" @click="$emit('logout')">{{ copy.common.signOut }}</button>
      </div>
    </div>
  </nav>
</template>
