<script setup lang="ts">
import { ref, useId } from 'vue';
import { copy } from './copy';
defineProps<{ topic: 'home' | 'interests' | 'request' | 'invitations' }>();
const dialog = ref<HTMLDialogElement>();
const titleId = useId();
</script>

<template>
  <button class="help-trigger" type="button" :aria-label="copy.help[topic].title" aria-haspopup="dialog" @click="dialog?.showModal()">?</button>
  <Teleport to="body">
    <dialog ref="dialog" class="help-dialog" :aria-labelledby="titleId" @click="e => { if (e.target === dialog) dialog?.close(); }">
      <div class="help-heading">
        <h2 :id="titleId">{{ copy.help[topic].title }}</h2>
        <button class="help-close" type="button" aria-label="Close help" autofocus @click="dialog?.close()">×</button>
      </div>
      <ol><li v-for="step in copy.help[topic].steps" :key="step">{{ step }}</li></ol>
      <button class="solid-button" type="button" @click="dialog?.close()">Got it</button>
    </dialog>
  </Teleport>
</template>
