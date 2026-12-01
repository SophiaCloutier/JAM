<script setup lang="ts">
import AuthPanel from './AuthPanel.vue';
defineEmits<{ signedIn: [user: string] }>();
</script>
<template>
  <div class="sign-in-page">
    <AuthPanel @signed-in="$emit('signedIn', $event)" />
  </div>
</template>
