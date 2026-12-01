<script setup lang="ts">
import AuthPanel from './AuthPanel.vue';
defineEmits<{ signedIn: [user: string, isNew: boolean] }>();
</script>
<template>
  <div class="sign-in-page">
    <AuthPanel @signed-in="(user, isNew) => $emit('signedIn', user, isNew)" />
  </div>
</template>
