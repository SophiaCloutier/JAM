<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { copy } from './copy';
import AuthPanel from './AuthPanel.vue';
defineEmits<{ signedIn: [user: string] }>();
const showForm = ref(false);
async function start() {
  showForm.value = true;
  await nextTick();
  document.getElementById('auth-email')?.focus();
}
</script>
<template>
  <div class="landing" :class="{ 'with-form': showForm }">
    <section class="hero auth-intro">
      <div>
        <p class="overline">{{ copy.landing.overline }}</p>
        <h1>{{ copy.landing.title }}</h1>
        <p class="hero-copy">{{ copy.landing.tagline }}</p>
        <button v-if="!showForm" class="request-button landing-start" type="button" @click="start">
          {{ copy.landing.start }} <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
    <AuthPanel v-if="showForm" @signed-in="$emit('signedIn', $event)" />
  </div>
</template>
