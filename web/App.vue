<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { api } from './api';
import { copy } from './copy';
import Landing from './Landing.vue';
import ProfileNav from './ProfileNav.vue';
import { loadAdminEvents } from './requests';
import Walkthrough from './Walkthrough.vue';
const route = useRoute();
const user = ref(''),
  loading = ref(true),
  error = ref(''),
  admin = ref(false),
  touring = ref(false);
/** Only a sign-in that just created the account starts the tour; later sign-ins and reloads never do. */
function signedIn(id: string, isNew: boolean) {
  user.value = id;
  touring.value = isNew;
}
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
  <main id="main" class="dashboard">
    <a class="skip" href="#content">{{ copy.common.skipToContent }}</a>
    <header class="topbar">
      <RouterLink class="wordmark" to="/" :aria-label="copy.common.homeLabel"
        ><span>{{ copy.common.brand }}</span></RouterLink
      >
      <ProfileNav v-if="user" :user="user" :admin="admin" @logout="logout" />
    </header>

    <div id="content" :class="{ 'inner-page': user && route.path !== '/' }">
      <p v-if="error" class="notice error" role="alert">{{ error }}</p>
      <p v-if="loading" class="loading" role="status">{{ copy.common.loading }}</p>
      <Landing v-else-if="!user" @signed-in="signedIn" />
      <template v-else>
        <RouterLink v-if="route.path !== '/'" class="back-link" to="/">{{ copy.common.backHome }}</RouterLink>
        <RouterView />
        <Walkthrough v-if="touring" @done="touring = false" />
      </template>
    </div>

    <footer>
      <span>{{ copy.common.footerLeft }}</span><span>{{ copy.common.footerRight }}</span>
    </footer>
  </main>
</template>
