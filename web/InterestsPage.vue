<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { copy } from './copy';
import { mosaicPalette } from './palette';
import PageHelp from './PageHelp.vue';
import { MAX_INTERESTS, useInterests } from './useInterests';
import { didYouMean, suggestedTags } from '../shared/catalog';
const { tags, customs, pending, error, notice, load, toggle, addCustom } = useInterests();
const custom = ref(''),
  loadError = ref('');
const suggestion = computed(() => didYouMean(custom.value));
const choices = computed(() => [...new Set([...suggestedTags, ...customs.value, ...tags.value])]);
function add(value: string) {
  custom.value = '';
  return addCustom(value);
}
onMounted(() => {
  error.value = notice.value = '';
  load().catch(e => (loadError.value = (e as Error).message));
});
</script>
<template>
  <section class="hero">
    <div>
      <div class="title-with-help"><h1>{{ copy.interests.title }}</h1><PageHelp topic="interests" /></div>
      <p class="hero-copy">{{ copy.interests.intro }}</p>
    </div>
  </section>
  <p v-if="loadError" role="alert" class="notice error">{{ loadError }}</p>
  <p v-if="notice" role="status" class="notice">{{ notice }}</p>
  <article class="panel interests-panel">
    <div class="interest-list">
      <button
        v-for="(item, index) in choices"
        :key="item"
        type="button"
        :class="{ selected: tags.includes(item) }"
        :style="{ '--interest-color': mosaicPalette[index % mosaicPalette.length]!.color, '--interest-ink': mosaicPalette[index % mosaicPalette.length]!.ink }"
        :aria-pressed="tags.includes(item)"
        @click="toggle(item)"
      >
        {{ item }}
      </button>
    </div>
    <form class="add-interest" @submit.prevent="add(custom)">
      <label for="new-interest">{{ copy.interests.other }}</label>
      <input
        id="new-interest"
        v-model="custom"
        maxlength="40"
        minlength="2"
        required
        :placeholder="copy.interests.placeholder"
      />
      <button>{{ copy.interests.add }}</button>
      <p v-if="suggestion" class="suggestion" role="status">
        {{ copy.interests.didYouMean }} <b>{{ suggestion }}</b
        >?<button type="button" class="text-button" @click="add(suggestion)">
          {{ copy.interests.use(suggestion) }}
        </button>
      </p>
    </form>
    <p v-if="error" class="field-error" role="alert">{{ error }}</p>
    <p class="selection-count">{{ copy.interests.count(tags.length, MAX_INTERESTS) }}</p>
    <p class="save-status" :class="{ saving: pending.size }" role="status">
      <span class="save-dot" aria-hidden="true">{{ pending.size ? '' : '✓' }}</span>
      {{ pending.size ? copy.interests.saving : copy.interests.saved }}
    </p>
  </article>
</template>
