<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from './api';
import { copy } from './copy';
import Landing from './Landing.vue';
import { loadAdminEvents } from './requests';
const route = useRoute();
const user = ref(''),
  loading = ref(true),
  error = ref(''),
  admin = ref(false);
onMounted(async () => {
  try {
    user.value = (await api<{ user: string }>('/auth/current')).user;
  } catch {
  } finally {
    loading.value = false;
  }
});
watch(user, async value => {
  admin.value = !!value && (await loadAdminEvents()) !== null;
});
async function logout() {
  try {
    await api('/auth/logout');
    // A full reload clears every page's cached state before the next person signs in.
    window.location.assign('/');
  } catch (e) {
    error.value = (e as Error).message;
  }
}
</script>
<template>
  <main id="main" class="dashboard" :class="{ 'fill-screen': user && route.path === '/history' }">
    <a class="skip" href="#content">{{ copy.common.skipToContent }}</a>
    <header class="topbar">
      <RouterLink class="wordmark" to="/" :aria-label="copy.common.homeLabel"
        ><span>{{ copy.common.brand }}</span></RouterLink
      >
      <div v-if="user" class="account">
        <nav class="header-nav" :aria-label="copy.common.nav.label">
          <RouterLink class="nav-box nav-green" to="/interests">{{ copy.common.nav.interests }}</RouterLink>
          <RouterLink class="nav-box nav-blue" to="/history">{{ copy.common.nav.history }}</RouterLink>
          <RouterLink v-if="admin" class="nav-box nav-wine" to="/admin">{{ copy.common.nav.admin }}</RouterLink>
        </nav>
        <span>{{ user }}</span
        ><button type="button" @click="logout">{{ copy.common.signOut }}</button>
      </div>
    </header>

    <div id="content" :class="{ 'inner-page': user && route.path !== '/' }">
      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <p v-if="loading" class="loading" role="status">{{ copy.common.loading }}</p>
      <Landing v-else-if="!user" @signed-in="user = $event" />
      <template v-else>
        <RouterLink v-if="route.path !== '/'" class="back-link" to="/">{{ copy.common.backHome }}</RouterLink>
        <RouterView />
      </template>
    </div>

    <footer>
      <span>{{ copy.common.footerLeft }}</span><span>{{ copy.common.footerRight }}</span>
    </footer>
  </main>
</template>
