<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

/** A dropdown styled like DatePicker: a field button that opens a list below it.
 * Arrow keys, Home/End move between options; Enter or Space chooses; Escape or a click outside closes. */
const props = defineProps<{ modelValue: T; options: Array<{ value: T; label: string; disabled?: boolean }>; id?: string; labelledby?: string; describedby?: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: T] }>();

const open = ref(false);
const root = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
const trigger = ref<HTMLButtonElement | null>(null);
const current = computed(() => props.options.find(o => o.value === props.modelValue)?.label ?? '');

async function focusOption(index: number) {
  await nextTick();
  list.value?.querySelectorAll<HTMLButtonElement>('[role="option"]')[index]?.focus();
}
async function toggle() {
  open.value = !open.value;
  if (open.value) await focusOption(Math.max(0, props.options.findIndex(o => o.value === props.modelValue)));
}
function choose(value: T, disabled?: boolean) {
  if (disabled) return;
  emit('update:modelValue', value);
  open.value = false;
  trigger.value?.focus();
}
function onKey(event: KeyboardEvent, index: number) {
  const last = props.options.length - 1;
  const next = { ArrowDown: Math.min(index + 1, last), ArrowUp: Math.max(index - 1, 0), Home: 0, End: last }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  focusOption(next);
}
function onDocumentClick(event: MouseEvent) {
  if (open.value && root.value && !root.value.contains(event.target as Node)) open.value = false;
}
function onDocumentKey(event: KeyboardEvent) {
  if (open.value && event.key === 'Escape') {
    open.value = false;
    trigger.value?.focus();
  }
}
onMounted(() => {
  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onDocumentKey);
});
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  document.removeEventListener('keydown', onDocumentKey);
});
</script>

<template>
  <div ref="root" class="select-menu">
    <button
      :id="id"
      ref="trigger"
      type="button"
      class="date-field-button"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-labelledby="labelledby ? `${labelledby} ${id}` : undefined"
      :aria-describedby="describedby"
      :aria-invalid="describedby ? true : undefined"
      @click="toggle"
    >
      <span>{{ current }}</span>
      <span aria-hidden="true">{{ open ? '▴' : '▾' }}</span>
    </button>
    <div v-if="open" ref="list" class="select-list" role="listbox" :aria-labelledby="labelledby">
      <button
        v-for="(option, i) in options"
        :key="String(option.value)"
        type="button"
        role="option"
        class="select-option"
        :class="{ selected: option.value === modelValue }"
        :aria-selected="option.value === modelValue"
        :aria-disabled="option.disabled || undefined"
        @click="choose(option.value, option.disabled)"
        @keydown="onKey($event, i)"
      >
        {{ option.label }}
      </button>
    </div>
  </div>
</template>
