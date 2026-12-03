<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, useId, watch } from 'vue';
import { useRouter } from 'vue-router';
import { copy } from './copy';
/**
 * The one-time tour shown right after a new account is created. Each step can point at a real
 * part of the home page (by CSS selector): that element is outlined and the rest of the page dims.
 */
const emit = defineEmits<{ done: [] }>();
const router = useRouter();
const steps = copy.walkthrough.steps;
const index = ref(0),
  rect = ref<DOMRect | null>(null);
const step = computed(() => steps[index.value]!);
const last = computed(() => index.value === steps.length - 1);
const dialog = ref<HTMLDialogElement>();
const titleId = useId(),
  bodyId = useId();
/** Breathing room between the highlighted element and its outline. */
const PAD = 8;
let frame = 0;
/** Finds the current step's element (the home page loads lazily, so it may take a few frames) and measures it. */
function locate(tries = 60) {
  cancelAnimationFrame(frame);
  const selector = step.value.target;
  if (!selector) return void (rect.value = null);
  const el = document.querySelector(selector);
  if (!el) {
    rect.value = null;
    if (tries > 0) frame = requestAnimationFrame(() => locate(tries - 1));
    return;
  }
  rect.value = el.getBoundingClientRect();
}
async function show() {
  await nextTick();
  const selector = step.value.target;
  const el = selector && document.querySelector(selector);
  if (el) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  locate();
}
const remeasure = () => locate(0);
/** The card sits at the opposite end of the screen from the highlighted element so it never covers it. */
const cardAtTop = computed(() => !!rect.value && rect.value.top + rect.value.height / 2 > window.innerHeight / 2);
const spotlight = computed(() =>
  rect.value
    ? {
        top: `${rect.value.top - PAD}px`,
        left: `${rect.value.left - PAD}px`,
        width: `${rect.value.width + PAD * 2}px`,
        height: `${rect.value.height + PAD * 2}px`,
      }
    : undefined,
);
function finish(goTo?: string) {
  dialog.value?.close();
  emit('done');
  if (goTo) router.push(goTo);
}
watch(index, show);
onMounted(() => {
  if (router.currentRoute.value.path !== '/') router.replace('/');
  dialog.value?.showModal();
  show();
  window.addEventListener('resize', remeasure);
  window.addEventListener('scroll', remeasure, true);
});
onUnmounted(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener('resize', remeasure);
  window.removeEventListener('scroll', remeasure, true);
});
</script>

<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="walkthrough"
      :aria-labelledby="titleId"
      :aria-describedby="bodyId"
      @cancel.prevent="finish()"
    >
      <div v-if="spotlight" class="walkthrough-spotlight" :style="spotlight" aria-hidden="true"></div>
      <div v-else class="walkthrough-dim" aria-hidden="true"></div>
      <section class="walkthrough-card" :class="{ centered: !step.target, top: cardAtTop }">
        <div class="help-heading">
          <div>
            <p class="walkthrough-count" aria-live="polite">{{ copy.walkthrough.count(index + 1, steps.length) }}</p>
            <h2 :id="titleId">{{ step.title }}</h2>
          </div>
          <button class="help-close" type="button" :aria-label="copy.walkthrough.skip" @click="finish()">×</button>
        </div>
        <p :id="bodyId" class="walkthrough-body">{{ step.body }}</p>
        <div class="walkthrough-dots" aria-hidden="true">
          <span v-for="(_, i) in steps" :key="i" :class="{ active: i === index }"></span>
        </div>
        <div class="walkthrough-actions">
          <!-- Skip tour keeps the same place and meaning on every step, so a click there always exits. -->
          <button v-if="!last" key="skip" class="text-button" type="button" @click="finish()">{{ copy.walkthrough.skip }}</button>
          <span v-else></span>
          <div class="walkthrough-nav">
            <button v-if="index > 0" key="back" class="outline-button" type="button" @click="index--">{{ copy.walkthrough.back }}</button>
            <button v-if="!last" key="next" class="solid-button" type="button" autofocus @click="index++">
              {{ index === 0 ? copy.walkthrough.start : copy.walkthrough.next }}
            </button>
            <button v-else key="finish" class="solid-button" type="button" @click="finish('/interests')">{{ copy.walkthrough.finish }}</button>
          </div>
        </div>
      </section>
    </dialog>
  </Teleport>
</template>
